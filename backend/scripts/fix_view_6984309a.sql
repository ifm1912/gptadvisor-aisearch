-- Fix: csv_instruments_6984309a5da3c297faf0aa34
-- La entidad 6984309a es un vínculo de SAS (e4d2ba4f23d7ab360c218be4).
-- Categories, stats y fees no tienen datos propios → fallback a entidad SAS.
--
-- Cambios respecto al original:
--   [CAT]  instrument_category.entity_id → SAS (antes: propia, 0 datos)
--   [STAT] entity_instrument_native_stat.entity_id → SAS (antes: propia, 0 datos)
--   [FEE]  f_alt.entity_id → SAS (f sigue con propia para futuro COALESCE)

DROP MATERIALIZED VIEW IF EXISTS gpt_reporting.csv_instruments_6984309a5da3c297faf0aa34;

CREATE MATERIALIZED VIEW gpt_reporting.csv_instruments_6984309a5da3c297faf0aa34
TABLESPACE pg_default
AS WITH categories AS (
         SELECT i_1.id,
            ei_1.entity_id,
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'asset_type'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Asset Type",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'fixed_income_term'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Fixed Income Term",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'geography'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Geography",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'currency'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Currency",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'fixed_income_type'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Fixed Income Type",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'fixed_income_credit_quality'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Fixed Income Credit Quality",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'sector_or_theme'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Sector or Theme",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'management_type'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Management Type",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'market_capitalisation'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Market Capitalisation",
            string_agg(DISTINCT
                CASE
                    WHEN cat_1.type::text = 'distribution_type'::text THEN cat_1.name
                    ELSE NULL::character varying
                END::text, ', '::text) AS "Distribution Type",
            COALESCE(array_agg(DISTINCT cat_1.id) FILTER (WHERE cat_1.id IS NOT NULL), '{}'::integer[]) AS "categoryIds"
           FROM gpt_commonlayer.entity_instrument ei_1
             LEFT JOIN gpt_commonlayer.instrument i_1 ON ei_1.instrument_id::text = i_1.id::text
             -- [CAT] Cambio: ic.entity_id apunta a SAS en lugar de ei_1.entity_id
             LEFT JOIN gpt_commonlayer.instrument_category ic ON i_1.id::text = ic.instrument_id::text AND ic.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.category cat_1 ON ic.category_id = cat_1.id
          WHERE cat_1.exit = true AND ei_1.entity_id::text = '6984309a5da3c297faf0aa34'::text AND cat_1.name::text <> 'Other'::text AND cat_1.name::text <> 'Others'::text
          GROUP BY i_1.id, ei_1.entity_id
        ), stats AS (
         SELECT DISTINCT ON (i_1.id) i_1.id,
            eis2019.value AS "RTN_2019",
            eis2020.value AS "RTN_2020",
            eis2021.value AS "RTN_2021",
            eis2022.value AS "RTN_2022",
            eis2023.value AS "RTN_2023",
            eis2024.value AS "RTN_2024",
            eis2025.value AS "RTN_2025",
            eismtd_rtn.value AS "RTN_MTD",
            eis1w_rtn.value AS "RTN_1W",
            eis1m_rtn.value AS "RTN_1M",
            eis3m_rtn.value AS "RTN_3M",
            eis6m_rtn.value AS "RTN_6M",
            eisytd_rtn.value AS "RTN_YTD",
            eis1y_rtn.value AS "RTN_1Y",
            eis3y_rtn.value AS "RTN_3YA",
            eis5y_rtn.value AS "RTN_5YA",
            eis10y_rtn.value AS "RTN_10YA",
            eismtd_rtn.date AS "date_RTN",
            eis1y_drwdwn.value AS "DRWDWN_1Y",
            eis3y_drwdwn.value AS "DRWDWN_3Y",
            eis5y_drwdwn.value AS "DRWDWN_5Y",
            eis10y_drwdwn.value AS "DRWDWN_10Y",
            eis1y_stddev.value AS "STDDEV_1Y",
            eis3y_stddev.value AS "STDDEV_3Y",
            eis5y_stddev.value AS "STDDEV_5Y",
            eis10y_stddev.value AS "STDDEV_10Y",
            eis1y_sharpe.value AS "SHARPE_1Y",
            eis3y_sharpe.value AS "SHARPE_3Y",
            eis5y_sharpe.value AS "SHARPE_5Y",
            eis10y_sharpe.value AS "SHARPE_10Y",
            eis1y_alpha.value AS "ALPHA_1Y",
            eis3y_alpha.value AS "ALPHA_3Y",
            eis5y_alpha.value AS "ALPHA_5Y",
            eis10y_alpha.value AS "ALPHA_10Y",
            eis1y_beta.value AS "BETA_1Y",
            eis3y_beta.value AS "BETA_3Y",
            eis5y_beta.value AS "BETA_5Y",
            eis10y_beta.value AS "BETA_10Y",
            eis1y_r2.value AS "R2_1Y",
            eis3y_r2.value AS "R2_3Y",
            eis5y_r2.value AS "R2_5Y",
            eis10y_r2.value AS "R2_10Y",
            eis1y_trkerr.value AS "TRKERR_1Y",
            eis3y_trkerr.value AS "TRKERR_3Y",
            eis5y_trkerr.value AS "TRKERR_5Y",
            eis10y_trkerr.value AS "TRKERR_10Y",
            eis1y_infrat.value AS "INFRAT_1Y",
            eis3y_infrat.value AS "INFRAT_3Y",
            eis5y_infrat.value AS "INFRAT_5Y",
            eis10y_infrat.value AS "INFRAT_10Y",
            eis1y_corr.value AS "CORR_1Y",
            eis3y_corr.value AS "CORR_3Y",
            eis5y_corr.value AS "CORR_5Y",
            eis10y_corr.value AS "CORR_10Y",
            eis1y_drwdwn.date AS date_risks
           FROM gpt_commonlayer.instrument i_1
             JOIN gpt_commonlayer.entity_instrument ei_1 ON i_1.id::text = ei_1.instrument_id::text AND ei_1.entity_id::text = '6984309a5da3c297faf0aa34'::text
             -- [STAT] Todos los JOINs de stats apuntan a SAS
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis2019 ON i_1.id::text = eis2019.instrument_id::text AND eis2019.stat_code::text = 'RTN'::text AND eis2019.period_code::text = '2019'::text AND eis2019.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis2020 ON i_1.id::text = eis2020.instrument_id::text AND eis2020.stat_code::text = 'RTN'::text AND eis2020.period_code::text = '2020'::text AND eis2020.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis2021 ON i_1.id::text = eis2021.instrument_id::text AND eis2021.stat_code::text = 'RTN'::text AND eis2021.period_code::text = '2021'::text AND eis2021.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis2022 ON i_1.id::text = eis2022.instrument_id::text AND eis2022.stat_code::text = 'RTN'::text AND eis2022.period_code::text = '2022'::text AND eis2022.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis2023 ON i_1.id::text = eis2023.instrument_id::text AND eis2023.stat_code::text = 'RTN'::text AND eis2023.period_code::text = '2023'::text AND eis2023.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis2024 ON i_1.id::text = eis2024.instrument_id::text AND eis2024.stat_code::text = 'RTN'::text AND eis2024.period_code::text = '2024'::text AND eis2024.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis2025 ON i_1.id::text = eis2025.instrument_id::text AND eis2025.stat_code::text = 'RTN'::text AND eis2025.period_code::text = '2025'::text AND eis2025.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1w_rtn ON i_1.id::text = eis1w_rtn.instrument_id::text AND eis1w_rtn.stat_code::text = 'RTN'::text AND eis1w_rtn.period_code::text = '1W'::text AND eis1w_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1m_rtn ON i_1.id::text = eis1m_rtn.instrument_id::text AND eis1m_rtn.stat_code::text = 'RTN'::text AND eis1m_rtn.period_code::text = '1M'::text AND eis1m_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eismtd_rtn ON i_1.id::text = eismtd_rtn.instrument_id::text AND eismtd_rtn.stat_code::text = 'RTN'::text AND eismtd_rtn.period_code::text = 'MTD'::text AND eismtd_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3m_rtn ON i_1.id::text = eis3m_rtn.instrument_id::text AND eis3m_rtn.stat_code::text = 'RTN'::text AND eis3m_rtn.period_code::text = '3M'::text AND eis3m_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis6m_rtn ON i_1.id::text = eis6m_rtn.instrument_id::text AND eis6m_rtn.stat_code::text = 'RTN'::text AND eis6m_rtn.period_code::text = '6M'::text AND eis6m_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_rtn ON i_1.id::text = eis1y_rtn.instrument_id::text AND eis1y_rtn.stat_code::text = 'RTN'::text AND eis1y_rtn.period_code::text = '1Y'::text AND eis1y_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_rtn ON i_1.id::text = eis3y_rtn.instrument_id::text AND eis3y_rtn.stat_code::text = 'RTN'::text AND eis3y_rtn.period_code::text = '3YA'::text AND eis3y_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_rtn ON i_1.id::text = eis5y_rtn.instrument_id::text AND eis5y_rtn.stat_code::text = 'RTN'::text AND eis5y_rtn.period_code::text = '5YA'::text AND eis5y_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eisytd_rtn ON i_1.id::text = eisytd_rtn.instrument_id::text AND eisytd_rtn.stat_code::text = 'RTN'::text AND eisytd_rtn.period_code::text = 'YTD'::text AND eisytd_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_rtn ON i_1.id::text = eis10y_rtn.instrument_id::text AND eis10y_rtn.stat_code::text = 'RTN'::text AND eis10y_rtn.period_code::text = '10YA'::text AND eis10y_rtn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_drwdwn ON i_1.id::text = eis1y_drwdwn.instrument_id::text AND eis1y_drwdwn.stat_code::text = 'DRWDWN'::text AND eis1y_drwdwn.period_code::text = '1Y'::text AND eis1y_drwdwn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_drwdwn ON i_1.id::text = eis3y_drwdwn.instrument_id::text AND eis3y_drwdwn.stat_code::text = 'DRWDWN'::text AND eis3y_drwdwn.period_code::text = '3Y'::text AND eis3y_drwdwn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_drwdwn ON i_1.id::text = eis5y_drwdwn.instrument_id::text AND eis5y_drwdwn.stat_code::text = 'DRWDWN'::text AND eis5y_drwdwn.period_code::text = '5Y'::text AND eis5y_drwdwn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_drwdwn ON i_1.id::text = eis10y_drwdwn.instrument_id::text AND eis10y_drwdwn.stat_code::text = 'DRWDWN'::text AND eis10y_drwdwn.period_code::text = '10Y'::text AND eis10y_drwdwn.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_stddev ON i_1.id::text = eis1y_stddev.instrument_id::text AND eis1y_stddev.stat_code::text = 'STDDEV'::text AND eis1y_stddev.period_code::text = '1Y'::text AND eis1y_stddev.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_stddev ON i_1.id::text = eis3y_stddev.instrument_id::text AND eis3y_stddev.stat_code::text = 'STDDEV'::text AND eis3y_stddev.period_code::text = '3Y'::text AND eis3y_stddev.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_stddev ON i_1.id::text = eis5y_stddev.instrument_id::text AND eis5y_stddev.stat_code::text = 'STDDEV'::text AND eis5y_stddev.period_code::text = '5Y'::text AND eis5y_stddev.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_stddev ON i_1.id::text = eis10y_stddev.instrument_id::text AND eis10y_stddev.stat_code::text = 'STDDEV'::text AND eis10y_stddev.period_code::text = '10Y'::text AND eis10y_stddev.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_sharpe ON i_1.id::text = eis1y_sharpe.instrument_id::text AND eis1y_sharpe.stat_code::text = 'SHARPE'::text AND eis1y_sharpe.period_code::text = '1Y'::text AND eis1y_sharpe.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_sharpe ON i_1.id::text = eis3y_sharpe.instrument_id::text AND eis3y_sharpe.stat_code::text = 'SHARPE'::text AND eis3y_sharpe.period_code::text = '3Y'::text AND eis3y_sharpe.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_sharpe ON i_1.id::text = eis5y_sharpe.instrument_id::text AND eis5y_sharpe.stat_code::text = 'SHARPE'::text AND eis5y_sharpe.period_code::text = '5Y'::text AND eis5y_sharpe.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_sharpe ON i_1.id::text = eis10y_sharpe.instrument_id::text AND eis10y_sharpe.stat_code::text = 'SHARPE'::text AND eis10y_sharpe.period_code::text = '10Y'::text AND eis10y_sharpe.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_alpha ON i_1.id::text = eis1y_alpha.instrument_id::text AND eis1y_alpha.stat_code::text = 'ALPHA'::text AND eis1y_alpha.period_code::text = '1Y'::text AND eis1y_alpha.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_alpha ON i_1.id::text = eis3y_alpha.instrument_id::text AND eis3y_alpha.stat_code::text = 'ALPHA'::text AND eis3y_alpha.period_code::text = '3Y'::text AND eis3y_alpha.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_alpha ON i_1.id::text = eis5y_alpha.instrument_id::text AND eis5y_alpha.stat_code::text = 'ALPHA'::text AND eis5y_alpha.period_code::text = '5Y'::text AND eis5y_alpha.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_alpha ON i_1.id::text = eis10y_alpha.instrument_id::text AND eis10y_alpha.stat_code::text = 'ALPHA'::text AND eis10y_alpha.period_code::text = '10Y'::text AND eis10y_alpha.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_beta ON i_1.id::text = eis1y_beta.instrument_id::text AND eis1y_beta.stat_code::text = 'BETA'::text AND eis1y_beta.period_code::text = '1Y'::text AND eis1y_beta.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_beta ON i_1.id::text = eis3y_beta.instrument_id::text AND eis3y_beta.stat_code::text = 'BETA'::text AND eis3y_beta.period_code::text = '3Y'::text AND eis3y_beta.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_beta ON i_1.id::text = eis5y_beta.instrument_id::text AND eis5y_beta.stat_code::text = 'BETA'::text AND eis5y_beta.period_code::text = '5Y'::text AND eis5y_beta.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_beta ON i_1.id::text = eis10y_beta.instrument_id::text AND eis10y_beta.stat_code::text = 'BETA'::text AND eis10y_beta.period_code::text = '10Y'::text AND eis10y_beta.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_r2 ON i_1.id::text = eis1y_r2.instrument_id::text AND eis1y_r2.stat_code::text = 'R2'::text AND eis1y_r2.period_code::text = '1Y'::text AND eis1y_r2.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_r2 ON i_1.id::text = eis3y_r2.instrument_id::text AND eis3y_r2.stat_code::text = 'R2'::text AND eis3y_r2.period_code::text = '3Y'::text AND eis3y_r2.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_r2 ON i_1.id::text = eis5y_r2.instrument_id::text AND eis5y_r2.stat_code::text = 'R2'::text AND eis5y_r2.period_code::text = '5Y'::text AND eis5y_r2.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_r2 ON i_1.id::text = eis10y_r2.instrument_id::text AND eis10y_r2.stat_code::text = 'R2'::text AND eis10y_r2.period_code::text = '10Y'::text AND eis10y_r2.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_trkerr ON i_1.id::text = eis1y_trkerr.instrument_id::text AND eis1y_trkerr.stat_code::text = 'TRKERR'::text AND eis1y_trkerr.period_code::text = '1Y'::text AND eis1y_trkerr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_trkerr ON i_1.id::text = eis3y_trkerr.instrument_id::text AND eis3y_trkerr.stat_code::text = 'TRKERR'::text AND eis3y_trkerr.period_code::text = '3Y'::text AND eis3y_trkerr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_trkerr ON i_1.id::text = eis5y_trkerr.instrument_id::text AND eis5y_trkerr.stat_code::text = 'TRKERR'::text AND eis5y_trkerr.period_code::text = '5Y'::text AND eis5y_trkerr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_trkerr ON i_1.id::text = eis10y_trkerr.instrument_id::text AND eis10y_trkerr.stat_code::text = 'TRKERR'::text AND eis10y_trkerr.period_code::text = '10Y'::text AND eis10y_trkerr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_infrat ON i_1.id::text = eis1y_infrat.instrument_id::text AND eis1y_infrat.stat_code::text = 'INFRAT'::text AND eis1y_infrat.period_code::text = '1Y'::text AND eis1y_infrat.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_infrat ON i_1.id::text = eis3y_infrat.instrument_id::text AND eis3y_infrat.stat_code::text = 'INFRAT'::text AND eis3y_infrat.period_code::text = '3Y'::text AND eis3y_infrat.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_infrat ON i_1.id::text = eis5y_infrat.instrument_id::text AND eis5y_infrat.stat_code::text = 'INFRAT'::text AND eis5y_infrat.period_code::text = '5Y'::text AND eis5y_infrat.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_infrat ON i_1.id::text = eis10y_infrat.instrument_id::text AND eis10y_infrat.stat_code::text = 'INFRAT'::text AND eis10y_infrat.period_code::text = '10Y'::text AND eis10y_infrat.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis1y_corr ON i_1.id::text = eis1y_corr.instrument_id::text AND eis1y_corr.stat_code::text = 'CORR'::text AND eis1y_corr.period_code::text = '1Y'::text AND eis1y_corr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis3y_corr ON i_1.id::text = eis3y_corr.instrument_id::text AND eis3y_corr.stat_code::text = 'CORR'::text AND eis3y_corr.period_code::text = '3Y'::text AND eis3y_corr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis5y_corr ON i_1.id::text = eis5y_corr.instrument_id::text AND eis5y_corr.stat_code::text = 'CORR'::text AND eis5y_corr.period_code::text = '5Y'::text AND eis5y_corr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
             LEFT JOIN gpt_commonlayer.entity_instrument_native_stat eis10y_corr ON i_1.id::text = eis10y_corr.instrument_id::text AND eis10y_corr.stat_code::text = 'CORR'::text AND eis10y_corr.period_code::text = '10Y'::text AND eis10y_corr.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
        ), instrument_details AS (
         SELECT instrument.id,
            COALESCE(cibe_1.name, instrument.name) AS name,
            instrument.code,
            instrument_types.name AS type,
            instrument_types.translations::text AS translations,
            instrument_types.id AS "typeId",
            instrument.isin_code AS isin,
            COALESCE(company_cibe.id, company_inst.id) AS companyid,
            COALESCE(company_cibe.name, company_inst.name) AS "companyName",
            instrument.currency_code,
            COALESCE(array_agg(DISTINCT focus_list.id) FILTER (WHERE focus_list.id IS NOT NULL), '{}'::integer[]) AS "focusListsIds",
            cat_1."categoryIds",
            cat_1.entity_id AS "categoryEntity"
           FROM gpt_commonlayer.entity_instrument
             FULL JOIN gpt_commonlayer.instrument ON entity_instrument.instrument_id::text = instrument.id::text
             LEFT JOIN gpt_commonlayer.custom_instrument_by_entity cibe_1 ON cibe_1.id = entity_instrument.custom_id
             LEFT JOIN gpt_commonlayer.company company_cibe ON company_cibe.id::text = cibe_1.issuer_id::text
             LEFT JOIN gpt_commonlayer.instrument_focus_list ON instrument_focus_list.instrument_id::text = instrument.id::text
             LEFT JOIN gpt_commonlayer.focus_list ON focus_list.id = instrument_focus_list.focus_list_id AND focus_list.entity_id::text = entity_instrument.entity_id::text
             LEFT JOIN categories cat_1 ON entity_instrument.instrument_id::text = cat_1.id::text
             LEFT JOIN gpt_commonlayer.company company_inst ON company_inst.id::text = instrument.issuer_id::text
             LEFT JOIN gpt_commonlayer.instrument_types ON instrument_types.id = instrument.type
          WHERE entity_instrument.state = 'O'::bpchar AND entity_instrument.entity_id::text = '6984309a5da3c297faf0aa34'::text OR instrument.type = 0::numeric OR instrument.type = 3::numeric
          GROUP BY instrument.id, cibe_1.name, instrument.name, instrument.code, instrument_types.id, instrument_types.name, (instrument_types.translations::text), instrument.isin_code, instrument.currency_code, company_cibe.id, company_cibe.name, company_inst.id, company_inst.name, cat_1."categoryIds", cat_1.entity_id
        ), focus_lists_agg AS (
         SELECT ifl.instrument_id,
            string_agg(DISTINCT fl.name::text, ', '::text) AS "Focus list"
           FROM gpt_commonlayer.instrument_focus_list ifl
             LEFT JOIN gpt_commonlayer.focus_list fl ON ifl.focus_list_id = fl.id AND fl.entity_id::text = '6984309a5da3c297faf0aa34'::text
          GROUP BY ifl.instrument_id
        )
 SELECT i.id,
    iv.isin,
    iv.code AS ticker,
    i.market,
    iv.name,
    COALESCE((m.equivalences -> '6984309a5da3c297faf0aa34'::text) ->> 'code'::text, i.market::text) AS market_code,
    -- [FEE] COALESCE: f = propia (futuro), f_alt = SAS (fallback)
    COALESCE(NULLIF(f.total_expense_ratio, 'NaN'::double precision), NULLIF(f_alt.total_expense_ratio, 'NaN'::double precision)) AS total_expense_ratio,
    COALESCE(NULLIF(f.management, 'NaN'::double precision), NULLIF(f_alt.management, 'NaN'::double precision)) AS management_fee,
    COALESCE(NULLIF(f.success, 'NaN'::double precision), NULLIF(f_alt.success, 'NaN'::double precision)) AS performance_fee,
    i.closing AS fund_closing_status,
    iv."companyName" AS management_company_name,
    i.risk,
    i.ucit AS ucit_iic_indicator,
    i.hedged_nav AS nav_hedge_indicator,
    i.complexity AS complexity_indicator,
    iv.type AS product_type,
    cat."Asset Type" AS asset_type,
    cat."Fixed Income Term" AS fixed_income_term,
    cat."Geography" AS geography,
    COALESCE(NULLIF(iv.currency_code::text, ''::text), NULLIF(cat."Currency", ''::text), 'N/A'::text) AS currency,
    cat."Fixed Income Type" AS fixed_income_type,
    cat."Fixed Income Credit Quality" AS fixed_income_credit_quality,
    cat."Sector or Theme" AS sector_or_theme,
    cat."Management Type" AS management_type,
    cat."Market Capitalisation" AS market_capitalisation,
    cat."Distribution Type" AS distribution_type,
    i.transferable,
    cibe.fund_of_funds AS fund_of_funds_indicator,
    cibe.distribution_channel AS class_type,
    cibe.fund_group_description AS fund_group_code,
    i.sfdr AS sustainability_article,
    cibe.distributes_dividends,
    sv."RTN_2019" AS performance_2019,
    sv."RTN_2020" AS performance_2020,
    sv."RTN_2021" AS performance_2021,
    sv."RTN_2022" AS performance_2022,
    sv."RTN_2023" AS performance_2023,
    sv."RTN_2024" AS performance_2024,
    sv."RTN_2025" AS performance_2025,
    sv."RTN_YTD" AS ytd_rate_of_return,
    sv."RTN_MTD" AS mtd_rate_of_return,
    sv."RTN_3M" AS rate_3m,
    sv."RTN_6M" AS rate_6m,
    sv."RTN_1Y" AS rate_1y,
    sv."RTN_3YA" AS rate_3ya,
    sv."RTN_5YA" AS rate_5ya,
    sv."DRWDWN_1Y" AS drawdown_1y,
    sv."DRWDWN_3Y" AS drawdown_3y,
    sv."DRWDWN_5Y" AS drawdown_5y,
    sv."STDDEV_1Y" AS standard_deviation_1y,
    sv."STDDEV_3Y" AS standard_deviation_3y,
    sv."STDDEV_5Y" AS standard_deviation_5y,
    sv."SHARPE_1Y" AS sharpe_ratio_1y,
    sv."SHARPE_3Y" AS sharpe_ratio_3y,
    sv."SHARPE_5Y" AS sharpe_ratio_5y,
    sv."ALPHA_1Y" AS alpha_1y,
    sv."ALPHA_3Y" AS alpha_3y,
    sv."ALPHA_5Y" AS alpha_5y,
    sv."BETA_1Y" AS beta_1y,
    sv."BETA_3Y" AS beta_3y,
    sv."BETA_5Y" AS beta_5y,
    sv."R2_1Y" AS r_squared_1y,
    sv."R2_3Y" AS r_squared_3y,
    sv."R2_5Y" AS r_squared_5y,
    sv."TRKERR_1Y" AS tracking_error_1y,
    sv."TRKERR_3Y" AS tracking_error_3y,
    sv."TRKERR_5Y" AS tracking_error_5y,
    sv."INFRAT_1Y" AS information_ratio_1y,
    sv."INFRAT_3Y" AS information_ratio_3y,
    sv."INFRAT_5Y" AS information_ratio_5y,
    sv."CORR_1Y" AS correlation_1y,
    sv."CORR_3Y" AS correlation_3y,
    sv."CORR_5Y" AS correlation_5y,
    fl_agg."Focus list" AS focus_list
   FROM instrument_details iv
     LEFT JOIN gpt_commonlayer.instrument i ON i.id::text = iv.id::text
     LEFT JOIN gpt_commonlayer.entity_instrument ei ON i.id::text = ei.instrument_id::text AND ei.entity_id::text = '6984309a5da3c297faf0aa34'::text
     -- [FEE] f = entidad propia (para futuro cuando tenga fees propias)
     LEFT JOIN gpt_commonlayer.fee f ON i.id::text = f.instrument_id::text AND f.entity_id::text = '6984309a5da3c297faf0aa34'::text
     -- [FEE] f_alt = SAS (fallback)
     LEFT JOIN gpt_commonlayer.fee f_alt ON i.id::text = f_alt.instrument_id::text AND f_alt.entity_id::text = 'e4d2ba4f23d7ab360c218be4'::text
     LEFT JOIN categories cat ON iv.id::text = cat.id::text
     LEFT JOIN stats sv ON sv.id::text = iv.id::text
     LEFT JOIN focus_lists_agg fl_agg ON iv.id::text = fl_agg.instrument_id::text
     LEFT JOIN gpt_commonlayer.custom_instrument_by_entity cibe ON cibe.id = ei.custom_id
     LEFT JOIN gpt_commonlayer.market m ON m.code = i.market::text
  WHERE i.type <> ALL (ARRAY[0::numeric, 3::numeric])
  ORDER BY fl_agg."Focus list"
WITH DATA;
