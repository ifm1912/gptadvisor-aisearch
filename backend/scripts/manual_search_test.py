"""
Tests for search relevance and multi-word query behavior.

Run with: python -m pytest tests/test_search_relevance.py -v -s
Or standalone: python tests/test_search_relevance.py
"""

import asyncio
import json
from dataclasses import dataclass

import httpx

BASE_URL = "http://localhost:8000/api/v1"


@dataclass
class SearchResult:
    """Represents a search result for analysis."""
    query: str
    total_count: int
    first_results: list[dict]

    def __str__(self) -> str:
        lines = [
            f"\n{'='*60}",
            f"Query: '{self.query}'",
            f"Total results: {self.total_count}",
            f"First 5 results:",
        ]
        for i, r in enumerate(self.first_results[:5], 1):
            name = r.get('name', 'N/A')[:50]
            mgmt = r.get('management_company_name', 'N/A')[:30]
            lines.append(f"  {i}. {name}")
            lines.append(f"     Gestora: {mgmt}")
        return "\n".join(lines)


def create_single_term_query(term: str) -> dict:
    """Create QuerySpec with single-term OR logic using ILIKE (contains)."""
    return {
        "base": "instruments",
        "filters": {
            "id": "root",
            "logicalOperator": "AND",
            "children": [
                {
                    "id": "search_text_group",
                    "logicalOperator": "OR",
                    "children": [
                        {
                            "id": "search_name",
                            "type": "column",
                            "column": "name",
                            "operator": "contains",  # ILIKE for consistent behavior
                            "value": term,
                        },
                        {
                            "id": "search_isin",
                            "type": "column",
                            "column": "isin",
                            "operator": "contains",
                            "value": term,
                        },
                        {
                            "id": "search_mgmt",
                            "type": "column",
                            "column": "management_company_name",
                            "operator": "contains",  # ILIKE for consistent behavior
                            "value": term,
                        },
                    ],
                }
            ],
        },
        "columns": ["name", "isin", "management_company_name", "asset_type"],
        "sort": [],
        "page": 1,
        "pageSize": 10,
    }


def create_tokenized_query(term: str) -> dict:
    """Create QuerySpec with tokenized AND logic (new behavior).

    Uses ILIKE (contains) for each token instead of fuzzy for more predictable matching.
    """
    tokens = [t for t in term.lower().split() if len(t) >= 2]

    if len(tokens) <= 1:
        return create_single_term_query(term)

    token_groups = []
    for i, token in enumerate(tokens):
        token_groups.append({
            "id": f"token_{i}",
            "logicalOperator": "OR",
            "children": [
                {
                    "id": f"token_{i}_name",
                    "type": "column",
                    "column": "name",
                    "operator": "contains",  # ILIKE instead of fuzzy
                    "value": token,
                },
                {
                    "id": f"token_{i}_isin",
                    "type": "column",
                    "column": "isin",
                    "operator": "contains",
                    "value": token,
                },
                {
                    "id": f"token_{i}_mgmt",
                    "type": "column",
                    "column": "management_company_name",
                    "operator": "contains",  # ILIKE instead of fuzzy
                    "value": token,
                },
            ],
        })

    return {
        "base": "instruments",
        "filters": {
            "id": "root",
            "logicalOperator": "AND",
            "children": [
                {
                    "id": "search_text_group",
                    "logicalOperator": "AND",
                    "children": token_groups,
                }
            ],
        },
        "columns": ["name", "isin", "management_company_name", "asset_type"],
        "sort": [],
        "page": 1,
        "pageSize": 10,
    }


async def run_search(client: httpx.AsyncClient, query_spec: dict) -> dict:
    """Execute a search and return the response."""
    # API expects querySpec wrapped in an object
    payload = {"querySpec": query_spec}
    response = await client.post(f"{BASE_URL}/search/structured", json=payload)
    response.raise_for_status()
    return response.json()


async def test_search(client: httpx.AsyncClient, term: str, use_tokenized: bool = True) -> SearchResult:
    """Test a search term and return results for analysis."""
    if use_tokenized:
        query_spec = create_tokenized_query(term)
    else:
        query_spec = create_single_term_query(term)

    result = await run_search(client, query_spec)

    return SearchResult(
        query=term,
        total_count=result.get("pagination", {}).get("totalCount", 0),
        first_results=result.get("data", []),
    )


async def main():
    """Run search tests and compare behaviors."""

    test_queries = [
        "small caps santander",
        "santander",
        "small caps",
        "global equity blackrock",
        "blackrock",
        "technology",
        "renta fija amundi",
        "msci world",
        "acc",  # Short term test
        "etf",  # Another short term
    ]

    async with httpx.AsyncClient(timeout=30.0) as client:
        print("\n" + "="*70)
        print("TESTING SEARCH BEHAVIOR")
        print("="*70)

        # Test with OLD behavior (single term OR)
        print("\n\n### OLD BEHAVIOR (OR entre campos, término completo) ###")
        for query in test_queries:
            try:
                result = await test_search(client, query, use_tokenized=False)
                print(result)
            except Exception as e:
                print(f"\nError testing '{query}': {e}")

        print("\n\n" + "="*70)

        # Test with NEW behavior (tokenized AND)
        print("\n\n### NEW BEHAVIOR (AND entre tokens, OR entre campos) ###")
        for query in test_queries:
            try:
                result = await test_search(client, query, use_tokenized=True)
                print(result)
            except Exception as e:
                print(f"\nError testing '{query}': {e}")

        print("\n\n" + "="*70)
        print("SUMMARY")
        print("="*70)

        # Direct comparison for key queries
        print("\n### Comparison for 'small caps santander' ###")
        old_result = await test_search(client, "small caps santander", use_tokenized=False)
        new_result = await test_search(client, "small caps santander", use_tokenized=True)
        print(f"OLD (OR): {old_result.total_count} results")
        print(f"NEW (AND tokens): {new_result.total_count} results")

        if new_result.first_results:
            print("\nNew behavior first results:")
            for r in new_result.first_results[:3]:
                print(f"  - {r.get('name', 'N/A')[:60]}")
                print(f"    Gestora: {r.get('management_company_name', 'N/A')}")


if __name__ == "__main__":
    asyncio.run(main())
