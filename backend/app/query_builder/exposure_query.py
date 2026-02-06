"""
Matched Exposures Query Builder.

Builds SQL queries to fetch exposure data that matched filter criteria.
This is used to enrich search results with the actual exposure values
that caused them to match exposure filters.
"""

from typing import Any

from app.core.config import settings
from app.schemas.query import FilterCondition


def build_matched_exposures_query(
    instrument_ids: list[int],
    exposure_filters: list[FilterCondition],
) -> tuple[str, dict[str, Any]]:
    """
    Build a SQL query to fetch exposures matching the filter criteria.

    For each instrument ID, returns the exposures that matched the applied
    exposure filters. This allows the caller to verify that filters worked
    correctly by seeing the actual exposure data.

    Args:
        instrument_ids: List of instrument IDs to fetch exposures for
        exposure_filters: List of exposure FilterCondition objects that were applied

    Returns:
        Tuple of (sql, params) where:
        - sql: The SQL query string with parameter placeholders
        - params: Dict of parameter values

    Example:
        >>> filters = [FilterCondition(type="exposure", exposureType="country", exposureSubtype="USA", operator="exists")]
        >>> sql, params = build_matched_exposures_query([1, 2, 3], filters)
        >>> # sql will select exposures from instruments 1,2,3 where exposure_type='country' AND exposure_subtype='USA'
    """
    if not instrument_ids or not exposure_filters:
        return "", {}

    params: dict[str, Any] = {}
    param_counter = 0

    def next_param(prefix: str = "p") -> str:
        nonlocal param_counter
        param_counter += 1
        return f"{prefix}_{param_counter}"

    def add_param(value: Any, prefix: str = "p") -> str:
        name = next_param(prefix)
        params[name] = value
        return f":{name}"

    # Build instrument ID list parameter (use list for ANY() operator)
    ids_param = add_param(list(instrument_ids), "ids")

    # Build conditions for each exposure filter
    filter_conditions: list[str] = []

    for ef in exposure_filters:
        conditions: list[str] = []

        # Filter by exposure type
        type_param = add_param(ef.exposure_type, "exp_type")
        conditions.append(f"e.exposure_type = {type_param}")

        # Handle different filter scenarios
        if ef.operator == "fuzzy" and ef.exposure_type == "topTenPositions":
            # Fuzzy search on topTenPositions - match using word similarity
            if ef.value:
                fuzzy_param = add_param(ef.value, "fuzzy")
                conditions.append(f"e.exposure_subtype %> {fuzzy_param}")

        elif ef.operator == "exists":
            # Existence check with optional subtype
            if ef.exposure_subtype:
                subtype_param = add_param(ef.exposure_subtype, "exp_subtype")
                conditions.append(f"e.exposure_subtype = {subtype_param}")

        elif ef.exposure_field == "weight":
            # Weight comparison
            if ef.exposure_subtype:
                subtype_param = add_param(ef.exposure_subtype, "exp_subtype")
                # topTenPositions uses fuzzy matching (word_similarity) for company names
                if ef.exposure_type == "topTenPositions":
                    conditions.append(f"e.exposure_subtype %> {subtype_param}")
                else:
                    conditions.append(f"e.exposure_subtype = {subtype_param}")

            match ef.operator:
                case "gt":
                    weight_param = add_param(ef.value, "weight")
                    conditions.append(f"e.weight > {weight_param}")
                case "gte":
                    weight_param = add_param(ef.value, "weight")
                    conditions.append(f"e.weight >= {weight_param}")
                case "lt":
                    weight_param = add_param(ef.value, "weight")
                    conditions.append(f"e.weight < {weight_param}")
                case "lte":
                    weight_param = add_param(ef.value, "weight")
                    conditions.append(f"e.weight <= {weight_param}")
                case "between":
                    if isinstance(ef.value, (list, tuple)) and len(ef.value) == 2:
                        min_param = add_param(ef.value[0], "weight_min")
                        max_param = add_param(ef.value[1], "weight_max")
                        conditions.append(f"e.weight BETWEEN {min_param} AND {max_param}")
                case "equals":
                    weight_param = add_param(ef.value, "weight")
                    conditions.append(f"e.weight = {weight_param}")

        elif ef.exposure_field == "subtype":
            # Subtype comparison
            match ef.operator:
                case "equals":
                    subtype_param = add_param(ef.value, "exp_subtype")
                    conditions.append(f"e.exposure_subtype = {subtype_param}")
                case "in":
                    if isinstance(ef.value, (list, tuple)) and len(ef.value) > 0:
                        subtype_params = [add_param(v, "exp_subtype") for v in ef.value]
                        conditions.append(f"e.exposure_subtype IN ({', '.join(subtype_params)})")
                case "contains":
                    like_param = add_param(f"%{ef.value}%", "exp_subtype")
                    conditions.append(f"e.exposure_subtype ILIKE {like_param}")

        if conditions:
            filter_conditions.append(f"({' AND '.join(conditions)})")

    # Combine all filter conditions with OR (match any filter)
    if not filter_conditions:
        return "", {}

    filter_clause = " OR ".join(filter_conditions)

    # Build the final query
    sql = f"""
        SELECT
            e.instrument_id,
            e.exposure_type,
            e.exposure_subtype,
            e.weight
        FROM {settings.table_exposures} e
        WHERE e.instrument_id = ANY({ids_param})
          AND ({filter_clause})
        ORDER BY e.instrument_id, e.exposure_type, e.weight DESC NULLS LAST
    """

    return sql.strip(), params
