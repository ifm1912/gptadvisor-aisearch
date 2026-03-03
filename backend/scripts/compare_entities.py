"""
Compare column coverage between two entity materialized views in PostgreSQL.

Usage:
    cd backend
    .venv/bin/python scripts/compare_entities.py
"""

import asyncio
import asyncpg

# ── Connection ──────────────────────────────────────────────────────
DB_HOST = "51.12.63.225"
DB_PORT = 5432
DB_NAME = "gpt_data"
DB_USER = "data"
DB_PASS = "unCUsAlorseN"

# ── Entities ────────────────────────────────────────────────────────
CURRENT_ENTITY = "e4d2ba4f23d7ab360c218be4"
NEW_ENTITY = "6984309a5da3c297faf0aa34"

CURRENT_LABEL = f"CURRENT ({CURRENT_ENTITY[:8]}…)"
NEW_LABEL = f"NEW     ({NEW_ENTITY[:8]}…)"


def table_instruments(entity: str) -> str:
    return f"gpt_reporting.csv_instruments_{entity}"


def table_exposures(entity: str) -> str:
    return f"gpt_reporting.csv_exposures_{entity}"


# ── Helpers ─────────────────────────────────────────────────────────

async def relation_exists(conn: asyncpg.Connection, schema: str, name: str) -> bool:
    """Check if a table OR materialized view exists."""
    # Check regular tables/views
    found = await conn.fetchval(
        "SELECT EXISTS(SELECT 1 FROM information_schema.tables "
        "WHERE table_schema=$1 AND table_name=$2)",
        schema, name,
    )
    if found:
        return True
    # Check materialized views
    found = await conn.fetchval(
        "SELECT EXISTS(SELECT 1 FROM pg_matviews "
        "WHERE schemaname=$1 AND matviewname=$2)",
        schema, name,
    )
    return found


async def get_row_count(conn: asyncpg.Connection, table: str) -> int:
    schema, name = table.split(".", 1)
    return await conn.fetchval(f'SELECT COUNT(*) FROM "{schema}"."{name}"')


async def get_columns(conn: asyncpg.Connection, table: str) -> list[str]:
    """Get columns from pg_attribute (works for tables, views, matviews)."""
    schema, name = table.split(".", 1)
    rows = await conn.fetch(
        """
        SELECT a.attname
        FROM pg_attribute a
        JOIN pg_class c ON a.attrelid = c.oid
        JOIN pg_namespace n ON c.relnamespace = n.oid
        WHERE n.nspname = $1 AND c.relname = $2
          AND a.attnum > 0 AND NOT a.attisdropped
        ORDER BY a.attnum
        """,
        schema, name,
    )
    return [r["attname"] for r in rows]


async def get_coverage(conn: asyncpg.Connection, table: str, columns: list[str]) -> dict:
    """Return {column: {total, non_null, pct}} for each column."""
    schema, name = table.split(".", 1)
    qualified = f'"{schema}"."{name}"'

    total = await conn.fetchval(f"SELECT COUNT(*) FROM {qualified}")
    if total == 0:
        return {c: {"total": 0, "non_null": 0, "pct": 0.0} for c in columns}

    # Build a single query that counts non-null for every column
    parts = ", ".join(f'COUNT("{c}") AS "{c}"' for c in columns)
    row = await conn.fetchrow(f"SELECT {parts} FROM {qualified}")

    result = {}
    for c in columns:
        nn = row[c]
        result[c] = {"total": total, "non_null": nn, "pct": round(nn / total * 100, 2)}
    return result


async def get_distinct_values(conn: asyncpg.Connection, table: str, column: str, limit: int = 15) -> list:
    schema, name = table.split(".", 1)
    qualified = f'"{schema}"."{name}"'
    rows = await conn.fetch(
        f'SELECT "{column}", COUNT(*) AS cnt FROM {qualified} '
        f'WHERE "{column}" IS NOT NULL GROUP BY "{column}" ORDER BY cnt DESC LIMIT {limit}'
    )
    return [(r[column], r["cnt"]) for r in rows]


# ── Display helpers ─────────────────────────────────────────────────

def print_header(title: str):
    w = 100
    print()
    print("=" * w)
    print(f"  {title}")
    print("=" * w)


def print_coverage_table(columns: list[str], cov_a: dict, cov_b: dict, label_a: str, label_b: str):
    """Print side-by-side coverage comparison."""
    col_w = 30
    num_w = 10
    pct_w = 8

    header = (
        f"{'Column':<{col_w}} "
        f"{'NonNull':>{num_w}} {'%':>{pct_w}}  "
        f"{'NonNull':>{num_w}} {'%':>{pct_w}}  "
        f"{'Diff':>{pct_w}}"
    )
    sub = (
        f"{'':<{col_w}} "
        f"{label_a:>{num_w+pct_w+1}}  "
        f"{label_b:>{num_w+pct_w+1}}  "
        f"{'':{pct_w}}"
    )
    print(sub)
    print(header)
    print("-" * len(header))

    for c in columns:
        a = cov_a.get(c, {"non_null": 0, "pct": 0.0})
        b = cov_b.get(c, {"non_null": 0, "pct": 0.0})
        diff = b["pct"] - a["pct"]
        diff_str = f"{diff:+.1f}pp" if diff != 0 else "="

        marker = ""
        if abs(diff) > 10:
            marker = " ⚠️"
        elif a["pct"] == 0 and b["pct"] == 0:
            marker = " (empty)"

        print(
            f"{c:<{col_w}} "
            f"{a['non_null']:>{num_w},} {a['pct']:>{pct_w}.1f}%  "
            f"{b['non_null']:>{num_w},} {b['pct']:>{pct_w}.1f}%  "
            f"{diff_str:>{pct_w}}{marker}"
        )


# ── Main ────────────────────────────────────────────────────────────

async def main():
    conn = await asyncpg.connect(
        host=DB_HOST, port=DB_PORT, database=DB_NAME,
        user=DB_USER, password=DB_PASS,
    )

    try:
        # ── 1. Check all relations exist ────────────────────────────
        relations = {
            "instruments_current": table_instruments(CURRENT_ENTITY),
            "instruments_new": table_instruments(NEW_ENTITY),
            "exposures_current": table_exposures(CURRENT_ENTITY),
            "exposures_new": table_exposures(NEW_ENTITY),
        }

        print_header("RELATION EXISTENCE CHECK (tables + materialized views)")
        existing = {}
        for label, t in relations.items():
            schema, name = t.split(".", 1)
            exists = await relation_exists(conn, schema, name)
            existing[label] = exists
            status = "✅ EXISTS" if exists else "❌ NOT FOUND"
            print(f"  {label:<25} {t:<70} {status}")

        # Must have at least both instruments views
        if not existing["instruments_current"] or not existing["instruments_new"]:
            print("\n❌ ABORT: Both instruments views are required.")
            return

        has_exposures = existing["exposures_current"] and existing["exposures_new"]
        if not has_exposures:
            print("\n⚠️  Exposures comparison will be skipped (one or both views missing).")

        # ── 2. Row counts ───────────────────────────────────────────
        print_header("ROW COUNTS")

        cnt_instr_cur = await get_row_count(conn, relations["instruments_current"])
        cnt_instr_new = await get_row_count(conn, relations["instruments_new"])
        diff_i = cnt_instr_new - cnt_instr_cur
        diff_i_pct = (diff_i / cnt_instr_cur * 100) if cnt_instr_cur else 0
        print(f"  {'INSTRUMENTS':<15} Current: {cnt_instr_cur:>8,}   New: {cnt_instr_new:>8,}   Diff: {diff_i:+,} ({diff_i_pct:+.1f}%)")

        if has_exposures:
            cnt_exp_cur = await get_row_count(conn, relations["exposures_current"])
            cnt_exp_new = await get_row_count(conn, relations["exposures_new"])
            diff_e = cnt_exp_new - cnt_exp_cur
            diff_e_pct = (diff_e / cnt_exp_cur * 100) if cnt_exp_cur else 0
            print(f"  {'EXPOSURES':<15} Current: {cnt_exp_cur:>8,}   New: {cnt_exp_new:>8,}   Diff: {diff_e:+,} ({diff_e_pct:+.1f}%)")

        # ── 3. Column comparison (instruments) ──────────────────────
        cols_cur = await get_columns(conn, relations["instruments_current"])
        cols_new = await get_columns(conn, relations["instruments_new"])

        only_in_current = set(cols_cur) - set(cols_new)
        only_in_new = set(cols_new) - set(cols_cur)
        common = [c for c in cols_cur if c in set(cols_new)]

        print_header("INSTRUMENTS — COLUMN DIFFERENCES")
        if only_in_current:
            print(f"  Only in CURRENT ({len(only_in_current)}):")
            for c in sorted(only_in_current):
                print(f"    - {c}")
        if only_in_new:
            print(f"  Only in NEW ({len(only_in_new)}):")
            for c in sorted(only_in_new):
                print(f"    + {c}")
        if not only_in_current and not only_in_new:
            print(f"  Both have the same {len(common)} columns ✅")

        # ── 4. Coverage comparison (instruments) ────────────────────
        print_header("INSTRUMENTS — COLUMN COVERAGE (non-null %)")
        cov_cur = await get_coverage(conn, relations["instruments_current"], common)
        cov_new = await get_coverage(conn, relations["instruments_new"], common)
        print_coverage_table(common, cov_cur, cov_new, CURRENT_LABEL, NEW_LABEL)

        # ── 5. Exposures (if both exist) ────────────────────────────
        if has_exposures:
            cols_exp_cur = await get_columns(conn, relations["exposures_current"])
            cols_exp_new = await get_columns(conn, relations["exposures_new"])

            only_exp_cur = set(cols_exp_cur) - set(cols_exp_new)
            only_exp_new = set(cols_exp_new) - set(cols_exp_cur)
            common_exp = [c for c in cols_exp_cur if c in set(cols_exp_new)]

            print_header("EXPOSURES — COLUMN DIFFERENCES")
            if only_exp_cur:
                print(f"  Only in CURRENT ({len(only_exp_cur)}):")
                for c in sorted(only_exp_cur):
                    print(f"    - {c}")
            if only_exp_new:
                print(f"  Only in NEW ({len(only_exp_new)}):")
                for c in sorted(only_exp_new):
                    print(f"    + {c}")
            if not only_exp_cur and not only_exp_new:
                print(f"  Both have the same {len(common_exp)} columns ✅")

            print_header("EXPOSURES — COLUMN COVERAGE (non-null %)")
            cov_exp_cur = await get_coverage(conn, relations["exposures_current"], common_exp)
            cov_exp_new = await get_coverage(conn, relations["exposures_new"], common_exp)
            print_coverage_table(common_exp, cov_exp_cur, cov_exp_new, CURRENT_LABEL, NEW_LABEL)

            print_header("EXPOSURES — DISTRIBUTION BY exposure_type")
            for label, t in [("CURRENT", relations["exposures_current"]), ("NEW", relations["exposures_new"])]:
                print(f"\n  {label}:")
                vals = await get_distinct_values(conn, t, "exposure_type", limit=20)
                for v, cnt in vals:
                    print(f"    {v:<25} {cnt:>10,}")

        # ── 6. Product type distribution ────────────────────────────
        print_header("INSTRUMENTS — DISTRIBUTION BY product_type")
        for label, t in [("CURRENT", relations["instruments_current"]), ("NEW", relations["instruments_new"])]:
            print(f"\n  {label}:")
            vals = await get_distinct_values(conn, t, "product_type", limit=20)
            for v, cnt in vals:
                print(f"    {str(v):<25} {cnt:>10,}")

        # ── 7. Summary ──────────────────────────────────────────────
        print_header("SUMMARY")
        print(f"  Instruments: {cnt_instr_cur:,} (current) vs {cnt_instr_new:,} (new)")
        print(f"  Common columns: {len(common)}")
        print(f"  Only in current: {len(only_in_current)}")
        print(f"  Only in new: {len(only_in_new)}")

        big_diffs = []
        for c in common:
            diff = cov_new[c]["pct"] - cov_cur[c]["pct"]
            if abs(diff) > 5:
                big_diffs.append((c, cov_cur[c]["pct"], cov_new[c]["pct"], diff))

        if big_diffs:
            print(f"\n  Columns with >5pp coverage difference ({len(big_diffs)}):")
            big_diffs.sort(key=lambda x: abs(x[3]), reverse=True)
            for c, pct_a, pct_b, diff in big_diffs:
                print(f"    {c:<30} {pct_a:>6.1f}% → {pct_b:>6.1f}%  ({diff:+.1f}pp)")
        else:
            print("\n  No columns with >5pp coverage difference ✅")

        # Columns in our app's COLUMN_TYPES that are missing from the new view
        app_columns = [
            "id", "market", "ticker", "isin", "name", "market_code",
            "total_expense_ratio", "management_fee", "performance_fee",
            "product_type", "asset_type", "class_type", "management_type",
            "market_capitalisation", "distribution_type",
            "geography", "currency", "sector_or_theme",
            "fixed_income_term", "fixed_income_type", "fixed_income_credit_quality",
            "risk", "ucit_iic_indicator", "nav_hedge_indicator",
            "fund_of_funds_indicator", "complexity_indicator", "transferable",
            "fund_closing_status", "sustainability_article", "distributes_dividends",
            "performance_2019", "performance_2020", "performance_2021",
            "performance_2022", "performance_2023", "performance_2024", "performance_2025",
            "ytd_rate_of_return", "mtd_rate_of_return",
            "rate_3m", "rate_6m", "rate_1y", "rate_3ya", "rate_5ya",
            "drawdown_1y", "drawdown_3y", "drawdown_5y",
            "standard_deviation_1y", "standard_deviation_3y", "standard_deviation_5y",
            "sharpe_ratio_1y", "sharpe_ratio_3y", "sharpe_ratio_5y",
            "alpha_1y", "alpha_3y", "alpha_5y",
            "beta_1y", "beta_3y", "beta_5y",
            "r_squared_1y", "r_squared_3y", "r_squared_5y",
            "tracking_error_1y", "tracking_error_3y", "tracking_error_5y",
            "information_ratio_1y", "information_ratio_3y", "information_ratio_5y",
            "correlation_1y", "correlation_3y", "correlation_5y",
            "management_company_name", "fund_group_code", "focus_list",
        ]
        missing_from_new = [c for c in app_columns if c not in set(cols_new)]
        if missing_from_new:
            print(f"\n  ⚠️  App columns MISSING from new view ({len(missing_from_new)}):")
            for c in missing_from_new:
                print(f"    - {c}")
        else:
            print(f"\n  All {len(app_columns)} app columns present in new view ✅")

        print()

    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
