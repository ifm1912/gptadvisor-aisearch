"""
QuerySpec to SQL Compiler.

Compiles QuerySpec structures into executable SQL queries with proper
parameterization for security.
"""

from dataclasses import dataclass, field
from typing import Any

from app.core.config import settings
from app.schemas.query import FilterCondition, FilterGroup, QuerySpec

from .operators import (
    FuzzyType,
    get_column_type,
    get_fuzzy_operator_for_column,
    get_fuzzy_type,
    is_fuzzy_column,
)
from .validators import validate_query_spec


@dataclass
class CompiledQuery:
    """Result of compiling a QuerySpec."""

    sql: str
    count_sql: str
    params: dict[str, Any] = field(default_factory=dict)


class QueryCompiler:
    """
    Compiles QuerySpec to SQL.

    This compiler generates parameterized SQL queries from QuerySpec objects.
    It handles:
    - Column filters with various operators
    - Exposure filters with EXISTS subqueries
    - Nested AND/OR groups
    - Default business rules (class_type, product_type)
    - Fuzzy search with pg_trgm (% and %> operators)
    - Relevance-based ordering for fuzzy searches
    - Pagination and sorting
    - Prioritization of "Favoritos Andbank"
    """

    def __init__(self, validate: bool = True):
        """
        Initialize the compiler.

        Args:
            validate: Whether to validate QuerySpec before compiling
        """
        self.validate = validate
        self._param_counter = 0
        self._params: dict[str, Any] = {}
        # Fuzzy search state for relevance ordering
        self._fuzzy_terms: list[str] = []
        self._fuzzy_columns: list[str] = []

    def compile(self, query_spec: QuerySpec) -> CompiledQuery:
        """
        Compile a QuerySpec to SQL.

        Args:
            query_spec: The query specification to compile

        Returns:
            CompiledQuery with SQL and parameters

        Raises:
            InvalidQuerySpecError: If validation fails
        """
        # Reset state
        self._param_counter = 0
        self._params = {}
        self._fuzzy_terms = []
        self._fuzzy_columns = []

        # Validate if enabled
        if self.validate:
            validate_query_spec(query_spec)

        # Extract fuzzy filters for relevance ordering
        fuzzy_filters = self._extract_fuzzy_filters(query_spec.filters)
        if fuzzy_filters:
            # Collect all unique search terms for multi-token scoring
            self._fuzzy_terms = list(dict.fromkeys(f[1] for f in fuzzy_filters))
            self._fuzzy_columns = list(dict.fromkeys(f[0] for f in fuzzy_filters))

        # Build the query parts
        select_clause = self._build_select(query_spec)
        from_clause = self._build_from(query_spec)
        where_clause = self._build_where(query_spec)
        order_clause = self._build_order(query_spec)
        limit_clause = self._build_pagination(query_spec)

        # Assemble full query
        sql = f"{select_clause}\n{from_clause}\n{where_clause}\n{order_clause}\n{limit_clause}"

        # Build count query (without pagination and order)
        count_sql = f"SELECT COUNT(*) as total\n{from_clause}\n{where_clause}"

        return CompiledQuery(
            sql=sql.strip(),
            count_sql=count_sql.strip(),
            params=self._params,
        )

    def _extract_fuzzy_filters(self, group: FilterGroup) -> list[tuple[str, str]]:
        """
        Extract all fuzzy column filters from the FilterGroup.

        Returns:
            List of tuples (column_name, search_term) for each fuzzy filter
        """
        fuzzy_filters: list[tuple[str, str]] = []

        def traverse(node: FilterGroup | FilterCondition | dict) -> None:
            if isinstance(node, FilterGroup):
                for child in node.children:
                    traverse(child)
            elif isinstance(node, FilterCondition):
                if (
                    node.operator == "fuzzy"
                    and node.type == "column"
                    and node.column
                    and node.value
                    and is_fuzzy_column(node.column)
                ):
                    fuzzy_filters.append((node.column, str(node.value)))
            elif isinstance(node, dict):
                if "children" in node:
                    traverse(FilterGroup.model_validate(node))
                elif (
                    node.get("operator") == "fuzzy"
                    and node.get("type") == "column"
                    and node.get("column")
                    and node.get("value")
                    and is_fuzzy_column(node.get("column", ""))
                ):
                    fuzzy_filters.append((node["column"], str(node["value"])))

        traverse(group)
        return fuzzy_filters

    def _next_param(self, prefix: str = "p") -> str:
        """Generate next parameter name."""
        self._param_counter += 1
        return f"{prefix}_{self._param_counter}"

    def _add_param(self, value: Any, prefix: str = "p") -> str:
        """Add a parameter and return its placeholder name."""
        name = self._next_param(prefix)
        self._params[name] = value
        return f":{name}"

    def _build_select(self, query_spec: QuerySpec) -> str:
        """Build SELECT clause."""
        # Always include id for tracking
        columns_set = {"id"}
        columns = ["i.id"]

        # Add requested columns
        for col in query_spec.columns:
            if col not in columns_set:
                columns_set.add(col)
                columns.append(f"i.{col}")

        # Add sort columns (required for SELECT DISTINCT with ORDER BY)
        for sort in query_spec.sort:
            if sort.column == "focus_list":
                continue  # handled as _focus_list_priority below
            if sort.column not in columns_set:
                columns_set.add(sort.column)
                columns.append(f"i.{sort.column}")

        # Always add focus_list priority expression so favorites appear first
        columns.append(
            "(CASE WHEN i.focus_list IS NOT NULL THEN 0 ELSE 1 END) AS _focus_list_priority"
        )

        # Add internal relevance score if fuzzy search is active
        # Required for SELECT DISTINCT + ORDER BY relevance
        if self._fuzzy_terms and self._fuzzy_columns:
            score_expr = self._build_relevance_score_expr()
            columns.append(f"{score_expr} AS _relevance_score")

        return f"SELECT DISTINCT {', '.join(columns)}"

    def _build_relevance_score_expr(self) -> str:
        """
        Build SQL expression for calculating relevance score.

        Uses pg_trgm word_similarity function.
        When multiple tokens are searched, averages scores across all tokens.
        When multiple columns are searched, uses GREATEST per token to take the maximum.

        Example for "small caps santander" on columns name, management_company_name:
        (
          GREATEST(word_similarity(i.name, 'small'), word_similarity(i.management_company_name, 'small')) +
          GREATEST(word_similarity(i.name, 'caps'), word_similarity(i.management_company_name, 'caps')) +
          GREATEST(word_similarity(i.name, 'santander'), word_similarity(i.management_company_name, 'santander'))
        ) / 3.0
        """
        if not self._fuzzy_terms:
            return "0"

        token_scores: list[str] = []

        for term in self._fuzzy_terms:
            # Add parameter for this term
            fuzzy_param = self._add_param(term, "fuzzy_score")

            # Build scores for each column for this term
            col_scores: list[str] = []
            for col in self._fuzzy_columns:
                fuzzy_type = get_fuzzy_type(col)
                if fuzzy_type == FuzzyType.SIMILARITY:
                    col_scores.append(f"similarity(i.{col}, {fuzzy_param})")
                else:  # WORD_SIMILARITY
                    col_scores.append(f"word_similarity(i.{col}, {fuzzy_param})")

            # Take GREATEST across columns for this token
            if len(col_scores) == 1:
                token_scores.append(col_scores[0])
            else:
                token_scores.append(f"GREATEST({', '.join(col_scores)})")

        # Average across all tokens
        if len(token_scores) == 1:
            return token_scores[0]
        return f"({' + '.join(token_scores)}) / {float(len(token_scores))}"

    def _build_from(self, query_spec: QuerySpec) -> str:
        """Build FROM clause."""
        return f"FROM {settings.table_instruments} i"

    def _build_where(self, query_spec: QuerySpec) -> str:
        """Build WHERE clause from user filters."""
        # Compile user filters
        if not query_spec.filters.is_empty():
            user_filters = self._compile_filter_group(query_spec.filters)
            if user_filters:
                return f"WHERE {user_filters}"
        return ""

    def _compile_filter_group(self, group: FilterGroup) -> str:
        """
        Recursively compile a filter group.

        Args:
            group: The filter group to compile

        Returns:
            SQL string for the group
        """
        if group.is_empty():
            return ""

        compiled_children: list[str] = []

        for child in group.children:
            if isinstance(child, FilterCondition):
                compiled = self._compile_filter_condition(child)
                if compiled:
                    compiled_children.append(compiled)
            elif isinstance(child, FilterGroup):
                compiled = self._compile_filter_group(child)
                if compiled:
                    compiled_children.append(f"({compiled})")
            elif isinstance(child, dict):
                # Handle dict case (from JSON parsing)
                if "children" in child:
                    nested_group = FilterGroup.model_validate(child)
                    compiled = self._compile_filter_group(nested_group)
                    if compiled:
                        compiled_children.append(f"({compiled})")
                else:
                    condition = FilterCondition.model_validate(child)
                    compiled = self._compile_filter_condition(condition)
                    if compiled:
                        compiled_children.append(compiled)

        if not compiled_children:
            return ""

        operator = f" {group.logical_operator} "
        return operator.join(compiled_children)

    def _compile_filter_condition(self, condition: FilterCondition) -> str:
        """
        Compile a single filter condition.

        Args:
            condition: The filter condition to compile

        Returns:
            SQL string for the condition
        """
        if condition.is_column_filter():
            return self._compile_column_filter(condition)
        elif condition.is_exposure_filter():
            return self._compile_exposure_filter(condition)
        return ""

    def _compile_column_filter(self, condition: FilterCondition) -> str:
        """Compile a column filter to SQL."""
        column = f"i.{condition.column}"
        operator = condition.operator
        value = condition.value

        # Handle fuzzy search
        if operator == "fuzzy" and condition.column and is_fuzzy_column(condition.column):
            return self._compile_fuzzy_filter(condition)

        # Handle different operators
        match operator:
            case "equals":
                param = self._add_param(value)
                return f"{column} = {param}"

            case "not_equals":
                param = self._add_param(value)
                return f"{column} != {param}"

            case "contains":
                param = self._add_param(f"%{value}%")
                return f"{column} ILIKE {param}"

            case "not_contains":
                param = self._add_param(f"%{value}%")
                return f"{column} NOT ILIKE {param}"

            case "gt":
                param = self._add_param(value)
                return f"{column} > {param}"

            case "gte":
                param = self._add_param(value)
                return f"{column} >= {param}"

            case "lt":
                param = self._add_param(value)
                return f"{column} < {param}"

            case "lte":
                param = self._add_param(value)
                return f"{column} <= {param}"

            case "between":
                if isinstance(value, (list, tuple)) and len(value) == 2:
                    param_min = self._add_param(value[0])
                    param_max = self._add_param(value[1])
                    return f"{column} BETWEEN {param_min} AND {param_max}"
                return ""

            case "in":
                if isinstance(value, (list, tuple)) and len(value) > 0:
                    params = [self._add_param(v) for v in value]
                    return f"{column} IN ({', '.join(params)})"
                return ""

            case "not_in":
                if isinstance(value, (list, tuple)) and len(value) > 0:
                    params = [self._add_param(v) for v in value]
                    return f"{column} NOT IN ({', '.join(params)})"
                return ""

            case "is_empty":
                return f"{column} IS NULL"

            case "is_not_empty":
                return f"{column} IS NOT NULL"

            case "fuzzy":
                return self._compile_fuzzy_filter(condition)

            case _:
                return ""

    def _compile_fuzzy_filter(self, condition: FilterCondition) -> str:
        """
        Compile a fuzzy search filter.

        Uses pg_trgm operators:
        - % (similarity) for 'name' column
        - %> (word_similarity) for other fuzzy columns
        """
        if not condition.column or not condition.value:
            return ""

        column = f"i.{condition.column}"
        param = self._add_param(condition.value)

        fuzzy_type = get_fuzzy_type(condition.column)
        if fuzzy_type == FuzzyType.SIMILARITY:
            # Use % operator for full string similarity
            return f"{column} % {param}"
        elif fuzzy_type == FuzzyType.WORD_SIMILARITY:
            # Use %> operator for word similarity
            return f"{column} %> {param}"
        else:
            # Default to similarity
            return f"{column} % {param}"

    def _compile_exposure_filter(self, condition: FilterCondition) -> str:
        """
        Compile an exposure filter to SQL using EXISTS subquery.

        Exposure filters check for the existence of specific exposures
        in the exposures table.
        """
        exposure_type = condition.exposure_type
        exposure_subtype = condition.exposure_subtype
        exposure_field = condition.exposure_field
        operator = condition.operator
        value = condition.value

        # Build the EXISTS subquery
        subquery_conditions = ["e.instrument_id = i.id"]

        # Filter by exposure type
        type_param = self._add_param(exposure_type, "exp_type")
        subquery_conditions.append(f"e.exposure_type = {type_param}")

        # Handle different scenarios
        if operator == "exists":
            # Just check existence of this exposure type/subtype
            if exposure_subtype:
                subtype_param = self._add_param(exposure_subtype, "exp_subtype")
                subquery_conditions.append(f"e.exposure_subtype = {subtype_param}")

        elif operator == "fuzzy" and exposure_type == "topTenPositions":
            # Fuzzy search on topTenPositions using word_similarity
            if value:
                fuzzy_param = self._add_param(value, "fuzzy")
                subquery_conditions.append(f"e.exposure_subtype %> {fuzzy_param}")

        elif exposure_field == "weight":
            # Weight comparisons
            if exposure_subtype:
                subtype_param = self._add_param(exposure_subtype, "exp_subtype")
                # topTenPositions uses fuzzy matching (word_similarity) for company names
                if exposure_type == "topTenPositions":
                    subquery_conditions.append(f"e.exposure_subtype %> {subtype_param}")
                else:
                    subquery_conditions.append(f"e.exposure_subtype = {subtype_param}")

            match operator:
                case "gt":
                    weight_param = self._add_param(value, "weight")
                    subquery_conditions.append(f"e.weight > {weight_param}")
                case "gte":
                    weight_param = self._add_param(value, "weight")
                    subquery_conditions.append(f"e.weight >= {weight_param}")
                case "lt":
                    weight_param = self._add_param(value, "weight")
                    subquery_conditions.append(f"e.weight < {weight_param}")
                case "lte":
                    weight_param = self._add_param(value, "weight")
                    subquery_conditions.append(f"e.weight <= {weight_param}")
                case "between":
                    if isinstance(value, (list, tuple)) and len(value) == 2:
                        min_param = self._add_param(value[0], "weight_min")
                        max_param = self._add_param(value[1], "weight_max")
                        subquery_conditions.append(f"e.weight BETWEEN {min_param} AND {max_param}")
                case "equals":
                    weight_param = self._add_param(value, "weight")
                    subquery_conditions.append(f"e.weight = {weight_param}")

        elif exposure_field == "subtype":
            # Subtype comparisons
            match operator:
                case "equals":
                    subtype_param = self._add_param(value, "exp_subtype")
                    subquery_conditions.append(f"e.exposure_subtype = {subtype_param}")
                case "in":
                    if isinstance(value, (list, tuple)) and len(value) > 0:
                        params = [self._add_param(v, "exp_subtype") for v in value]
                        subquery_conditions.append(f"e.exposure_subtype IN ({', '.join(params)})")
                case "contains":
                    like_param = self._add_param(f"%{value}%", "exp_subtype")
                    subquery_conditions.append(f"e.exposure_subtype ILIKE {like_param}")

        where_clause = " AND ".join(subquery_conditions)
        return f"EXISTS (SELECT 1 FROM {settings.table_exposures} e WHERE {where_clause})"

    def _build_order(self, query_spec: QuerySpec) -> str:
        """Build ORDER BY clause from user sorting criteria."""
        order_parts: list[str] = []

        # Prioritize focus_list items first when focus_list is in the sort criteria
        has_focus_list_sort = any(s.column == "focus_list" for s in query_spec.sort)
        if has_focus_list_sort:
            order_parts.append("_focus_list_priority ASC")

        # If fuzzy search is active, order by relevance score first
        if self._fuzzy_terms and self._fuzzy_columns:
            order_parts.append("_relevance_score DESC")

        # Add user-specified sorting with NULLS LAST to ensure NULLs appear at the end
        for sort in query_spec.sort:
            if sort.column == "focus_list":
                continue  # handled as _focus_list_priority above
            else:
                order_parts.append(f"i.{sort.column} {sort.direction} NULLS LAST")

        # Add default sort by name if no user sort (and no fuzzy relevance)
        if not query_spec.sort and not order_parts:
            order_parts.append("i.name ASC NULLS LAST")

        # Always add name as final tiebreaker for consistent ordering
        if order_parts and "i.name" not in order_parts[-1]:
            order_parts.append("i.name ASC NULLS LAST")

        return f"ORDER BY {', '.join(order_parts)}"

    def _build_pagination(self, query_spec: QuerySpec) -> str:
        """Build LIMIT/OFFSET clause."""
        limit_param = self._add_param(query_spec.page_size, "limit")
        offset = (query_spec.page - 1) * query_spec.page_size
        offset_param = self._add_param(offset, "offset")
        return f"LIMIT {limit_param} OFFSET {offset_param}"


# ============================================================================
# Convenience Functions
# ============================================================================


def compile_query(query_spec: QuerySpec, validate: bool = True) -> CompiledQuery:
    """
    Compile a QuerySpec to SQL.

    Args:
        query_spec: The query specification to compile
        validate: Whether to validate before compiling

    Returns:
        CompiledQuery with SQL and parameters
    """
    compiler = QueryCompiler(validate=validate)
    return compiler.compile(query_spec)


def compile_to_sql(query_spec: QuerySpec, validate: bool = True) -> tuple[str, dict[str, Any]]:
    """
    Compile a QuerySpec and return SQL + params tuple.

    Args:
        query_spec: The query specification to compile
        validate: Whether to validate before compiling

    Returns:
        Tuple of (sql, params)
    """
    result = compile_query(query_spec, validate)
    return result.sql, result.params


def extract_exposure_filters(query_spec: QuerySpec) -> list[FilterCondition]:
    """
    Extract all exposure filters from a QuerySpec's filter tree.

    Recursively traverses the filter tree and collects all FilterCondition
    objects where type="exposure".

    Args:
        query_spec: The query specification to extract from

    Returns:
        List of exposure FilterCondition objects
    """
    exposure_filters: list[FilterCondition] = []

    def _traverse(node: FilterGroup | FilterCondition) -> None:
        """Recursively traverse the filter tree."""
        if isinstance(node, FilterCondition):
            if node.is_exposure_filter():
                exposure_filters.append(node)
            return

        for child in node.children:
            _traverse(child)

    _traverse(query_spec.filters)
    return exposure_filters
