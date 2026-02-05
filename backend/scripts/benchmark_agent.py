#!/usr/bin/env python3
"""
Benchmark script for measuring agent response times.

Usage:
    cd backend
    python scripts/benchmark_agent.py

Requirements:
    - Backend server running on localhost:8000
    - pip install httpx rich
"""

import asyncio
import json
import statistics
import time
from dataclasses import dataclass

import httpx

# Configuration
BASE_URL = "http://localhost:8001/api/v1"
TIMEOUT = 120.0  # seconds (increased for slow responses)
DELAY_BETWEEN_REQUESTS = 5  # seconds to avoid rate limiting

# Test queries for /nl endpoint (reduced to avoid rate limits)
NL_QUERIES = [
    "fondos de tecnología",
    "fondos de renta fija europea",
    "fondos con exposición a USA",
]

# Test QuerySpec for /nl/analyze endpoint (simple tech funds filter)
ANALYZE_QUERY_SPEC = {
    "base": "instruments",
    "filters": {
        "id": "root",
        "logicalOperator": "AND",
        "children": [
            {
                "id": "f1",
                "type": "exposure",
                "exposureType": "equitysector",
                "exposureSubtype": "Technology",
                "operator": "exists"
            }
        ]
    },
    "columns": ["name", "isin", "asset_type", "ytd_rate_of_return"],
    "sort": [{"column": "ytd_rate_of_return", "direction": "DESC"}],
    "page": 1,
    "pageSize": 25
}


@dataclass
class BenchmarkResult:
    """Result of a single benchmark run."""
    endpoint: str
    query: str
    duration_ms: float
    success: bool
    error: str | None = None
    follow_ups_count: int = 0
    follow_ups_with_queryspec: int = 0


async def benchmark_nl_search(client: httpx.AsyncClient, query: str) -> BenchmarkResult:
    """Benchmark a single /nl search request."""
    start = time.perf_counter()
    try:
        response = await client.post(
            f"{BASE_URL}/search/nl",
            json={"query": query},
            timeout=TIMEOUT
        )
        duration_ms = (time.perf_counter() - start) * 1000

        if response.status_code == 200:
            data = response.json()
            follow_ups = data.get("followUps", [])
            follow_ups_with_qs = sum(1 for f in follow_ups if f.get("querySpec"))
            return BenchmarkResult(
                endpoint="/nl",
                query=query,
                duration_ms=duration_ms,
                success=True,
                follow_ups_count=len(follow_ups),
                follow_ups_with_queryspec=follow_ups_with_qs
            )
        else:
            return BenchmarkResult(
                endpoint="/nl",
                query=query,
                duration_ms=duration_ms,
                success=False,
                error=f"HTTP {response.status_code}: {response.text[:200]}"
            )
    except Exception as e:
        duration_ms = (time.perf_counter() - start) * 1000
        return BenchmarkResult(
            endpoint="/nl",
            query=query,
            duration_ms=duration_ms,
            success=False,
            error=str(e)
        )


async def benchmark_analyze(client: httpx.AsyncClient, result_count: int = 100) -> BenchmarkResult:
    """Benchmark a single /nl/analyze request."""
    start = time.perf_counter()
    try:
        response = await client.post(
            f"{BASE_URL}/search/nl/analyze",
            json={
                "appliedQuerySpec": ANALYZE_QUERY_SPEC,
                "resultCount": result_count
            },
            timeout=TIMEOUT
        )
        duration_ms = (time.perf_counter() - start) * 1000

        if response.status_code == 200:
            data = response.json()
            follow_ups = data.get("followUps", [])
            follow_ups_with_qs = sum(1 for f in follow_ups if f.get("querySpec"))
            return BenchmarkResult(
                endpoint="/nl/analyze",
                query="[analyze tech funds]",
                duration_ms=duration_ms,
                success=True,
                follow_ups_count=len(follow_ups),
                follow_ups_with_queryspec=follow_ups_with_qs
            )
        else:
            return BenchmarkResult(
                endpoint="/nl/analyze",
                query="[analyze tech funds]",
                duration_ms=duration_ms,
                success=False,
                error=f"HTTP {response.status_code}: {response.text[:200]}"
            )
    except Exception as e:
        duration_ms = (time.perf_counter() - start) * 1000
        return BenchmarkResult(
            endpoint="/nl/analyze",
            query="[analyze tech funds]",
            duration_ms=duration_ms,
            success=False,
            error=str(e)
        )


def print_results(results: list[BenchmarkResult], title: str):
    """Print benchmark results with statistics."""
    print(f"\n{'='*60}")
    print(f" {title}")
    print(f"{'='*60}")

    successful = [r for r in results if r.success]
    failed = [r for r in results if not r.success]

    print(f"\nTotal requests: {len(results)}")
    print(f"Successful: {len(successful)}")
    print(f"Failed: {len(failed)}")

    if failed:
        print("\nFailed requests:")
        for r in failed:
            print(f"  - {r.query}: {r.error}")

    if successful:
        times = [r.duration_ms for r in successful]
        print(f"\nResponse times (ms):")
        print(f"  Min:    {min(times):>8.0f} ms")
        print(f"  Max:    {max(times):>8.0f} ms")
        print(f"  Mean:   {statistics.mean(times):>8.0f} ms")
        print(f"  Median: {statistics.median(times):>8.0f} ms")
        if len(times) > 1:
            print(f"  StdDev: {statistics.stdev(times):>8.0f} ms")

        print(f"\nFollow-ups statistics:")
        total_followups = sum(r.follow_ups_count for r in successful)
        total_with_qs = sum(r.follow_ups_with_queryspec for r in successful)
        print(f"  Total follow-ups: {total_followups}")
        print(f"  With querySpec:   {total_with_qs} ({100*total_with_qs/max(total_followups,1):.0f}%)")

        print(f"\nDetailed results:")
        for r in successful:
            qs_info = f"({r.follow_ups_with_queryspec}/{r.follow_ups_count} with QS)"
            print(f"  {r.duration_ms:>6.0f} ms - {r.query[:40]:<40} {qs_info}")


async def run_benchmarks():
    """Run all benchmarks."""
    print("=" * 60)
    print(" Agent Response Time Benchmark")
    print("=" * 60)
    print(f"\nTarget: {BASE_URL}")
    print(f"Timeout: {TIMEOUT}s")

    # Check if server is running
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(f"{BASE_URL.replace('/api/v1', '')}/health", timeout=5.0)
            print(f"Server status: OK")
        except Exception as e:
            print(f"\n❌ ERROR: Cannot connect to server at {BASE_URL}")
            print(f"   Make sure the backend is running: cd backend && python -m uvicorn app.main:app")
            return

    async with httpx.AsyncClient() as client:
        # Benchmark /nl endpoint
        print(f"\n\n>>> Benchmarking /nl endpoint ({len(NL_QUERIES)} queries)...")
        print(f"    (waiting {DELAY_BETWEEN_REQUESTS}s between requests to avoid rate limits)")
        nl_results = []
        for i, query in enumerate(NL_QUERIES, 1):
            print(f"  [{i}/{len(NL_QUERIES)}] {query}...", end=" ", flush=True)
            result = await benchmark_nl_search(client, query)
            status = "✓" if result.success else "✗"
            print(f"{status} {result.duration_ms:.0f}ms")
            nl_results.append(result)
            # Wait between requests to avoid rate limiting
            if i < len(NL_QUERIES):
                await asyncio.sleep(DELAY_BETWEEN_REQUESTS)

        print_results(nl_results, "/nl Endpoint Results")

        # Benchmark /nl/analyze endpoint
        print(f"\n\n>>> Benchmarking /nl/analyze endpoint (2 requests)...")
        print(f"    (waiting {DELAY_BETWEEN_REQUESTS}s between requests to avoid rate limits)")
        analyze_results = []
        for i in range(2):
            print(f"  [{i+1}/2] Analyzing tech funds...", end=" ", flush=True)
            result = await benchmark_analyze(client, result_count=100 + i*50)
            status = "✓" if result.success else "✗"
            print(f"{status} {result.duration_ms:.0f}ms")
            analyze_results.append(result)
            # Wait between requests to avoid rate limiting
            if i < 1:
                await asyncio.sleep(DELAY_BETWEEN_REQUESTS)

        print_results(analyze_results, "/nl/analyze Endpoint Results")

        # Summary comparison
        nl_successful = [r for r in nl_results if r.success]
        analyze_successful = [r for r in analyze_results if r.success]

        if nl_successful and analyze_successful:
            print(f"\n{'='*60}")
            print(" COMPARISON SUMMARY")
            print(f"{'='*60}")
            nl_mean = statistics.mean([r.duration_ms for r in nl_successful])
            analyze_mean = statistics.mean([r.duration_ms for r in analyze_successful])
            print(f"\n  /nl mean:         {nl_mean:>6.0f} ms")
            print(f"  /nl/analyze mean: {analyze_mean:>6.0f} ms")
            diff = analyze_mean - nl_mean
            diff_pct = (diff / nl_mean) * 100 if nl_mean > 0 else 0
            print(f"  Difference:       {diff:>+6.0f} ms ({diff_pct:+.1f}%)")


if __name__ == "__main__":
    asyncio.run(run_benchmarks())
