/**
 * Centralized mock data for the AI ETF demo prototype.
 * 4 iShares AI ETFs + war-hedge instruments + product detail data + AI response texts.
 */

import type { Instrument } from "@/types/api";
import type { ProductDetailResponse, InstrumentInfo, PerformanceData, PerformancePoint } from "@/types/product";

// =============================================================================
// 4 iShares AI ETFs (for "AI iShares ETFs" flow)
// =============================================================================

export const DEMO_ETF_INSTRUMENTS: Instrument[] = [
  {
    id: 1001,
    name: "iShares AI Infrastructure UCITS ETF",
    isin: "IE000Q2EQ5K8",
    ticker: "AINF",
    market: "XETRA",
    product_type: "ETF",
    asset_type: "Equity",
    class_type: null,
    management_type: "Passive",
    style: null,
    market_capitalisation: "Large Cap",
    geography: "Global",
    currency: "EUR",
    sector_or_theme: "Technology",
    total_expense_ratio: 0.35,
    management_fee: 0.35,
    subscription_fee: null,
    redemption_fee: null,
    ytd_rate_of_return: 14.52,
    mtd_rate_of_return: 3.1,
    rate_3m: 7.2,
    rate_6m: 11.5,
    rate_1y: 31.8,
    rate_3ya: null,
    rate_5ya: null,
    performance_fee: null,
    performance_2019: null,
    performance_2020: null,
    performance_2021: null,
    performance_2022: null,
    performance_2023: null,
    performance_2024: 38.5,
    performance_2025: 14.52,
    risk: 6,
    standard_deviation_1y: 20.8,
    standard_deviation_3y: null,
    standard_deviation_5y: null,
    sharpe_ratio_1y: 1.53,
    sharpe_ratio_3y: null,
    sharpe_ratio_5y: null,
    drawdown_1y: -14.2,
    drawdown_3y: null,
    drawdown_5y: null,
    alpha_1y: 5.3,
    alpha_3y: null,
    alpha_5y: null,
    beta_1y: 1.18,
    beta_3y: null,
    beta_5y: null,
    management_company_name: "BlackRock / iShares",
    focus_list: null,
    market_code: "XETR",
    distribution_type: "Accumulation",
    ethic_fund_indicator: null,
    transferable: "Y",
    ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N",
    fund_of_funds_indicator: "N",
    complexity_indicator: "N",
    fund_closing_status: "Open",
    sustainability_article: "Article 8",
    distributes_dividends: "N",
    fund_group_code: null,
    fixed_income_term: null,
    fixed_income_type: null,
    fixed_income_credit_quality: null,
  },
  {
    id: 1002,
    name: "iShares Tech ETF",
    isin: "IE00B3WJKG14",
    ticker: "IUIT",
    market: "LSE",
    product_type: "ETF",
    asset_type: "Equity",
    class_type: null,
    management_type: "Passive",
    style: null,
    market_capitalisation: "Large Cap",
    geography: "United States",
    currency: "USD",
    sector_or_theme: "Technology",
    total_expense_ratio: 0.35,
    management_fee: 0.35,
    subscription_fee: null,
    redemption_fee: null,
    ytd_rate_of_return: 12.45,
    mtd_rate_of_return: 2.8,
    rate_3m: 6.9,
    rate_6m: 10.8,
    rate_1y: 28.6,
    rate_3ya: 12.5,
    rate_5ya: 18.2,
    performance_fee: null,
    performance_2019: 48.1,
    performance_2020: 43.8,
    performance_2021: 34.5,
    performance_2022: -28.2,
    performance_2023: 56.2,
    performance_2024: 32.4,
    performance_2025: 12.45,
    risk: 6,
    standard_deviation_1y: 19.5,
    standard_deviation_3y: 22.1,
    standard_deviation_5y: 21.8,
    sharpe_ratio_1y: 1.47,
    sharpe_ratio_3y: 0.58,
    sharpe_ratio_5y: 0.84,
    drawdown_1y: -13.5,
    drawdown_3y: -32.8,
    drawdown_5y: -32.8,
    alpha_1y: 4.2,
    alpha_3y: 1.8,
    alpha_5y: 3.5,
    beta_1y: 1.12,
    beta_3y: 1.15,
    beta_5y: 1.10,
    management_company_name: "BlackRock / iShares",
    focus_list: null,
    market_code: "LSE",
    distribution_type: "Accumulation",
    ethic_fund_indicator: null,
    transferable: "Y",
    ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N",
    fund_of_funds_indicator: "N",
    complexity_indicator: "N",
    fund_closing_status: "Open",
    sustainability_article: null,
    distributes_dividends: "N",
    fund_group_code: null,
    fixed_income_term: null,
    fixed_income_type: null,
    fixed_income_credit_quality: null,
  },
  {
    id: 1003,
    name: "iShares AI Adopters & Applications UCITS ETF",
    isin: "IE000RSKMIJ3",
    ticker: "AIAD",
    market: "XETRA",
    product_type: "ETF",
    asset_type: "Equity",
    class_type: null,
    management_type: "Passive",
    style: null,
    market_capitalisation: "Large Cap",
    geography: "Global",
    currency: "USD",
    sector_or_theme: "Technology",
    total_expense_ratio: 0.35,
    management_fee: 0.35,
    subscription_fee: null,
    redemption_fee: null,
    ytd_rate_of_return: 11.85,
    mtd_rate_of_return: 2.4,
    rate_3m: 5.8,
    rate_6m: 9.6,
    rate_1y: 26.4,
    rate_3ya: null,
    rate_5ya: null,
    performance_fee: null,
    performance_2019: null,
    performance_2020: null,
    performance_2021: null,
    performance_2022: null,
    performance_2023: null,
    performance_2024: 29.8,
    performance_2025: 11.85,
    risk: 6,
    standard_deviation_1y: 18.5,
    standard_deviation_3y: null,
    standard_deviation_5y: null,
    sharpe_ratio_1y: 1.43,
    sharpe_ratio_3y: null,
    sharpe_ratio_5y: null,
    drawdown_1y: -12.1,
    drawdown_3y: null,
    drawdown_5y: null,
    alpha_1y: 3.8,
    alpha_3y: null,
    alpha_5y: null,
    beta_1y: 1.08,
    beta_3y: null,
    beta_5y: null,
    management_company_name: "BlackRock / iShares",
    focus_list: null,
    market_code: "XETR",
    distribution_type: "Accumulation",
    ethic_fund_indicator: null,
    transferable: "Y",
    ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N",
    fund_of_funds_indicator: "N",
    complexity_indicator: "N",
    fund_closing_status: "Open",
    sustainability_article: "Article 8",
    distributes_dividends: "N",
    fund_group_code: null,
    fixed_income_term: null,
    fixed_income_type: null,
    fixed_income_credit_quality: null,
  },
  {
    id: 1004,
    name: "iShares AI Innovation Active UCITS ETF",
    isin: "IE000W3GXBR4",
    ticker: "AIIN",
    market: "XETRA",
    product_type: "ETF",
    asset_type: "Equity",
    class_type: null,
    management_type: "Active",
    style: null,
    market_capitalisation: "Large Cap",
    geography: "Global",
    currency: "USD",
    sector_or_theme: "Technology",
    total_expense_ratio: 0.50,
    management_fee: 0.50,
    subscription_fee: null,
    redemption_fee: null,
    ytd_rate_of_return: 16.32,
    mtd_rate_of_return: 3.8,
    rate_3m: 8.1,
    rate_6m: 13.2,
    rate_1y: 35.7,
    rate_3ya: null,
    rate_5ya: null,
    performance_fee: null,
    performance_2019: null,
    performance_2020: null,
    performance_2021: null,
    performance_2022: null,
    performance_2023: null,
    performance_2024: 42.3,
    performance_2025: 16.32,
    risk: 7,
    standard_deviation_1y: 24.1,
    standard_deviation_3y: null,
    standard_deviation_5y: null,
    sharpe_ratio_1y: 1.48,
    sharpe_ratio_3y: null,
    sharpe_ratio_5y: null,
    drawdown_1y: -18.5,
    drawdown_3y: null,
    drawdown_5y: null,
    alpha_1y: 7.2,
    alpha_3y: null,
    alpha_5y: null,
    beta_1y: 1.25,
    beta_3y: null,
    beta_5y: null,
    management_company_name: "BlackRock / iShares",
    focus_list: null,
    market_code: "XETR",
    distribution_type: "Accumulation",
    ethic_fund_indicator: null,
    transferable: "Y",
    ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N",
    fund_of_funds_indicator: "N",
    complexity_indicator: "N",
    fund_closing_status: "Open",
    sustainability_article: null,
    distributes_dividends: "N",
    fund_group_code: null,
    fixed_income_term: null,
    fixed_income_type: null,
    fixed_income_credit_quality: null,
  },
];

// =============================================================================
// 8 Demo War-Hedge Instruments (for "hedge against war" flow)
// =============================================================================

export const DEMO_WAR_HEDGE_INSTRUMENTS: Instrument[] = [
  {
    id: 2001, name: "iShares Physical Gold ETC", isin: "IE00B4ND3602", ticker: "IGLN", market: "LSE",
    product_type: "ETC", asset_type: "Commodities", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: null, geography: "Global", currency: "USD", sector_or_theme: "Gold",
    total_expense_ratio: 0.12, management_fee: 0.12, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 15.3, mtd_rate_of_return: 3.8, rate_3m: 9.2, rate_6m: 14.1, rate_1y: 22.5,
    rate_3ya: 8.9, rate_5ya: 10.2,
    performance_fee: null, performance_2019: 18.3, performance_2020: 24.5, performance_2021: -3.6,
    performance_2022: -0.3, performance_2023: 13.1, performance_2024: 27.2, performance_2025: 15.3,
    risk: 4, standard_deviation_1y: 13.2, standard_deviation_3y: 14.8, standard_deviation_5y: 14.1,
    sharpe_ratio_1y: 1.52, sharpe_ratio_3y: 0.58, sharpe_ratio_5y: 0.68,
    drawdown_1y: -7.1, drawdown_3y: -11.2, drawdown_5y: -15.8,
    alpha_1y: 3.1, alpha_3y: 1.2, alpha_5y: 1.5, beta_1y: 0.05, beta_3y: 0.04, beta_5y: 0.05,
    management_company_name: "BlackRock / iShares", focus_list: null, market_code: "LSE",
    distribution_type: "Physical", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
  {
    id: 2002, name: "Invesco Physical Gold ETC", isin: "IE00B579F325", ticker: "SGLD", market: "LSE",
    product_type: "ETC", asset_type: "Commodities", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: null, geography: "Global", currency: "USD", sector_or_theme: "Gold",
    total_expense_ratio: 0.12, management_fee: 0.12, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 15.1, mtd_rate_of_return: 3.7, rate_3m: 9.0, rate_6m: 13.9, rate_1y: 22.2,
    rate_3ya: 8.7, rate_5ya: 10.0,
    performance_fee: null, performance_2019: 18.1, performance_2020: 24.2, performance_2021: -3.8,
    performance_2022: -0.5, performance_2023: 12.9, performance_2024: 26.8, performance_2025: 15.1,
    risk: 4, standard_deviation_1y: 13.0, standard_deviation_3y: 14.5, standard_deviation_5y: 13.9,
    sharpe_ratio_1y: 1.48, sharpe_ratio_3y: 0.56, sharpe_ratio_5y: 0.66,
    drawdown_1y: -7.3, drawdown_3y: -11.5, drawdown_5y: -16.0,
    alpha_1y: 2.9, alpha_3y: 1.1, alpha_5y: 1.4, beta_1y: 0.05, beta_3y: 0.04, beta_5y: 0.05,
    management_company_name: "Invesco", focus_list: null, market_code: "LSE",
    distribution_type: "Physical", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
  {
    id: 2003, name: "iShares Oil & Gas Exploration & Production UCITS ETF", isin: "IE00B6R51Z18", ticker: "IOGP", market: "LSE",
    product_type: "ETF", asset_type: "Equity", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: "Large Cap", geography: "Global", currency: "USD", sector_or_theme: "Energy",
    total_expense_ratio: 0.55, management_fee: 0.55, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 8.7, mtd_rate_of_return: 2.1, rate_3m: 5.4, rate_6m: 9.8, rate_1y: 12.3,
    rate_3ya: 18.5, rate_5ya: 14.2,
    performance_fee: null, performance_2019: 5.2, performance_2020: -28.5, performance_2021: 52.3,
    performance_2022: 38.1, performance_2023: -5.2, performance_2024: 8.9, performance_2025: 8.7,
    risk: 6, standard_deviation_1y: 22.5, standard_deviation_3y: 25.8, standard_deviation_5y: 28.1,
    sharpe_ratio_1y: 0.45, sharpe_ratio_3y: 0.68, sharpe_ratio_5y: 0.48,
    drawdown_1y: -15.2, drawdown_3y: -18.5, drawdown_5y: -42.1,
    alpha_1y: -1.2, alpha_3y: 5.8, alpha_5y: 2.1, beta_1y: 0.85, beta_3y: 0.78, beta_5y: 0.82,
    management_company_name: "BlackRock / iShares", focus_list: null, market_code: "LSE",
    distribution_type: "Accumulation", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
  {
    id: 2004, name: "SPDR MSCI World Energy UCITS ETF", isin: "IE00BYTRR863", ticker: "WNRG", market: "XETRA",
    product_type: "ETF", asset_type: "Equity", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: "Large Cap", geography: "Global", currency: "USD", sector_or_theme: "Energy",
    total_expense_ratio: 0.30, management_fee: 0.30, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 7.2, mtd_rate_of_return: 1.8, rate_3m: 4.1, rate_6m: 8.2, rate_1y: 10.5,
    rate_3ya: 15.8, rate_5ya: 11.9,
    performance_fee: null, performance_2019: 8.5, performance_2020: -25.1, performance_2021: 42.8,
    performance_2022: 35.2, performance_2023: -2.8, performance_2024: 6.5, performance_2025: 7.2,
    risk: 5, standard_deviation_1y: 20.1, standard_deviation_3y: 23.2, standard_deviation_5y: 26.5,
    sharpe_ratio_1y: 0.42, sharpe_ratio_3y: 0.62, sharpe_ratio_5y: 0.42,
    drawdown_1y: -13.8, drawdown_3y: -16.2, drawdown_5y: -38.5,
    alpha_1y: -2.1, alpha_3y: 4.5, alpha_5y: 1.2, beta_1y: 0.82, beta_3y: 0.75, beta_5y: 0.80,
    management_company_name: "State Street / SPDR", focus_list: null, market_code: "XETR",
    distribution_type: "Accumulation", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
  {
    id: 2005, name: "iShares U.S. Aerospace & Defense ETF", isin: "IE000U9ODG19", ticker: "DFNS", market: "XETRA",
    product_type: "ETF", asset_type: "Equity", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: "Large Cap", geography: "United States", currency: "USD", sector_or_theme: "Defense",
    total_expense_ratio: 0.35, management_fee: 0.35, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 18.5, mtd_rate_of_return: 4.2, rate_3m: 11.3, rate_6m: 16.8, rate_1y: 32.1,
    rate_3ya: 14.2, rate_5ya: 12.8,
    performance_fee: null, performance_2019: 12.5, performance_2020: -8.2, performance_2021: 15.8,
    performance_2022: 18.5, performance_2023: 12.1, performance_2024: 28.5, performance_2025: 18.5,
    risk: 5, standard_deviation_1y: 16.8, standard_deviation_3y: 18.2, standard_deviation_5y: 19.5,
    sharpe_ratio_1y: 1.72, sharpe_ratio_3y: 0.72, sharpe_ratio_5y: 0.62,
    drawdown_1y: -8.5, drawdown_3y: -14.2, drawdown_5y: -22.8,
    alpha_1y: 8.2, alpha_3y: 3.5, alpha_5y: 2.1, beta_1y: 0.75, beta_3y: 0.72, beta_5y: 0.78,
    management_company_name: "BlackRock / iShares", focus_list: null, market_code: "XETR",
    distribution_type: "Accumulation", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
  {
    id: 2006, name: "VanEck Defense UCITS ETF", isin: "IE000YYE6WK5", ticker: "DFEN", market: "XETRA",
    product_type: "ETF", asset_type: "Equity", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: "Large Cap", geography: "Global", currency: "USD", sector_or_theme: "Defense",
    total_expense_ratio: 0.55, management_fee: 0.55, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 22.1, mtd_rate_of_return: 5.1, rate_3m: 13.5, rate_6m: 19.2, rate_1y: 38.5,
    rate_3ya: 18.9, rate_5ya: null,
    performance_fee: null, performance_2019: null, performance_2020: null, performance_2021: null,
    performance_2022: null, performance_2023: 25.8, performance_2024: 35.2, performance_2025: 22.1,
    risk: 5, standard_deviation_1y: 18.5, standard_deviation_3y: 19.8, standard_deviation_5y: null,
    sharpe_ratio_1y: 1.85, sharpe_ratio_3y: 0.92, sharpe_ratio_5y: null,
    drawdown_1y: -9.2, drawdown_3y: -12.5, drawdown_5y: null,
    alpha_1y: 10.5, alpha_3y: 6.2, alpha_5y: null, beta_1y: 0.68, beta_3y: 0.65, beta_5y: null,
    management_company_name: "VanEck", focus_list: null, market_code: "XETR",
    distribution_type: "Accumulation", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
  {
    id: 2007, name: "Invesco Bloomberg Commodity UCITS ETF", isin: "IE00BD6FTQ80", ticker: "CMOD", market: "LSE",
    product_type: "ETF", asset_type: "Commodities", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: null, geography: "Global", currency: "USD", sector_or_theme: "Commodities",
    total_expense_ratio: 0.19, management_fee: 0.19, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 5.8, mtd_rate_of_return: 1.5, rate_3m: 3.2, rate_6m: 6.1, rate_1y: 8.9,
    rate_3ya: 5.2, rate_5ya: 6.8,
    performance_fee: null, performance_2019: 7.5, performance_2020: -3.1, performance_2021: 27.1,
    performance_2022: 16.1, performance_2023: -7.9, performance_2024: 5.2, performance_2025: 5.8,
    risk: 4, standard_deviation_1y: 11.2, standard_deviation_3y: 13.5, standard_deviation_5y: 14.8,
    sharpe_ratio_1y: 0.62, sharpe_ratio_3y: 0.35, sharpe_ratio_5y: 0.42,
    drawdown_1y: -8.5, drawdown_3y: -15.2, drawdown_5y: -18.5,
    alpha_1y: 0.5, alpha_3y: -0.2, alpha_5y: 0.3, beta_1y: 0.15, beta_3y: 0.12, beta_5y: 0.14,
    management_company_name: "Invesco", focus_list: null, market_code: "LSE",
    distribution_type: "Accumulation", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
  {
    id: 2008, name: "Global X Uranium ETF", isin: "IE000NDWFGA5", ticker: "URNU", market: "XETRA",
    product_type: "ETF", asset_type: "Equity", class_type: null, management_type: "Passive", style: null,
    market_capitalisation: "Mid Cap", geography: "Global", currency: "USD", sector_or_theme: "Uranium",
    total_expense_ratio: 0.65, management_fee: 0.65, subscription_fee: null, redemption_fee: null,
    ytd_rate_of_return: 12.8, mtd_rate_of_return: 3.5, rate_3m: 8.1, rate_6m: 11.5, rate_1y: 25.2,
    rate_3ya: 28.5, rate_5ya: null,
    performance_fee: null, performance_2019: null, performance_2020: null, performance_2021: null,
    performance_2022: null, performance_2023: 42.1, performance_2024: 18.5, performance_2025: 12.8,
    risk: 6, standard_deviation_1y: 28.5, standard_deviation_3y: 32.1, standard_deviation_5y: null,
    sharpe_ratio_1y: 0.82, sharpe_ratio_3y: 0.85, sharpe_ratio_5y: null,
    drawdown_1y: -22.5, drawdown_3y: -28.1, drawdown_5y: null,
    alpha_1y: 5.8, alpha_3y: 12.5, alpha_5y: null, beta_1y: 0.45, beta_3y: 0.42, beta_5y: null,
    management_company_name: "Global X", focus_list: null, market_code: "XETR",
    distribution_type: "Accumulation", ethic_fund_indicator: null, transferable: "Y", ucit_iic_indicator: "Y",
    nav_hedge_indicator: "N", fund_of_funds_indicator: "N", complexity_indicator: "N", fund_closing_status: "Open",
    sustainability_article: null, distributes_dividends: "N", fund_group_code: null,
    fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null,
  },
];

// =============================================================================
// War Hedge AI Response Texts
// =============================================================================

export const DEMO_WAR_HEDGE_RESPONSE = {
  searchQuery: "hedge against war",
  aiMessage:
    "I found **8 products** to **hedge against geopolitical conflict and war risk**. These cover **gold** (traditional safe haven), **energy & oil** (supply disruption beneficiaries), **defense & aerospace** (direct beneficiaries), **broad commodities**, and **uranium** (nuclear energy demand).",
  explanation:
    "During periods of geopolitical tension and armed conflict, certain asset classes historically outperform: gold benefits from flight-to-safety flows, energy prices spike due to supply disruption fears, defense companies see increased government spending, and commodities broadly appreciate on inflation expectations. This selection provides diversified exposure across these war-hedge themes.",
  searchDescription: "8 products for geopolitical conflict hedging",
  followUpSuggestions: [
    { displayText: "Only show the one with lowest TER", fullQuery: "hedge against war lowest TER" },
    { displayText: "Focus on gold only", fullQuery: "gold ETFs and ETCs" },
    { displayText: "Show defense sector funds", fullQuery: "defense and aerospace ETFs" },
    { displayText: "Compare energy vs commodities", fullQuery: "compare energy ETFs vs broad commodities" },
  ],
};

export const DEMO_WAR_HEDGE_LOWEST_TER_RESPONSE = {
  aiMessage:
    "Filtering for **lowest cost**, the top 3 cheapest options are: **iShares Physical Gold ETC** and **Invesco Physical Gold ETC** (both at **0.12% TER**), and **Invesco Bloomberg Commodity ETF** at **0.19% TER**. The gold ETCs offer the purest safe-haven exposure at the lowest cost.",
  explanation:
    "Cost efficiency is key for hedging positions that may be held for extended periods. The two gold ETCs have identical TERs of 0.12%, which is exceptionally low. The Invesco Bloomberg Commodity ETF at 0.19% provides broader diversification across energy, metals, and agriculture commodities.",
  searchDescription: "3 cheapest war-hedge products by TER",
  followUpSuggestions: [
    { displayText: "Tell me more about iShares Physical Gold", fullQuery: "details on iShares Physical Gold ETC" },
    { displayText: "What about defense ETFs?", fullQuery: "defense and aerospace ETFs for war hedge" },
    { displayText: "Add some energy exposure", fullQuery: "cheapest energy ETFs" },
  ],
};

// =============================================================================
// AI Response Texts
// =============================================================================

export const DEMO_AI_RESPONSE = {
  searchQuery: "I want to buy ETFs that invest in AI",
  reformulatedQuery: "ETFs artificial intelligence AI investment",
  aiMessage:
    "I found **4 AI-focused ETFs from iShares**. They cover infrastructure, adoption, and active innovation strategies across the AI ecosystem.",
  deepDiveExplanation:
    "I found 4 AI-focused ETFs from iShares. They cover different parts of the AI investment ecosystem:\n\n\u2022 Infrastructure powering AI (chips, compute, data centers)\n\u2022 Companies adopting AI in products and services\n\u2022 Active strategies targeting emerging AI innovators\n\u2022 Broad tech exposure across the U.S. technology sector\n\nThis provides exposure to both the enablers and beneficiaries of artificial intelligence, all within the iShares ETF range.",
  followUpSuggestions: [
    { displayText: "Lowest cost ETFs", fullQuery: "AI ETFs with lowest TER" },
    { displayText: "Only infrastructure", fullQuery: "AI infrastructure ETFs" },
    { displayText: "Broader technology exposure", fullQuery: "broad technology sector ETFs" },
  ],
  filterChips: [
    { label: "ETF", field: "product_type" },
    { label: "AI", field: "sector_or_theme" },
  ],
};

// =============================================================================
// Product Detail mock (iShares AI ETFs + war-hedge instruments)
// =============================================================================

// ---------------------------------------------------------------------------
// Deterministic seeded PRNG (Mulberry32) — ensures same chart data every render
// ---------------------------------------------------------------------------
function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Box-Muller transform: uniform → normal distribution
function normalRandom(rng: () => number): number {
  const u1 = rng() || 1e-10;
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Generate realistic daily performance series using geometric Brownian motion
 * with volatility clustering (simple GARCH-like effect).
 *
 * Returns cumulative % returns starting from 0 (matching real API format).
 * Fund and benchmark are correlated but diverge realistically.
 */
function generatePerformanceSeries(
  months: number,
  annualReturn: number,
  seed: number = 42,
): PerformancePoint[] {
  const rng = mulberry32(seed);
  const points: PerformancePoint[] = [];

  const totalCalendarDays = Math.round(months * 30.44);
  const now = new Date();

  // Fund parameters
  const annualVol = Math.max(Math.abs(annualReturn) * 0.5, 8) / 100; // min 8% annual vol
  const dailyDrift = annualReturn / 100 / 252;
  const dailyVol = annualVol / Math.sqrt(252);

  // Benchmark: slightly lower return, slightly lower vol
  const benchDriftFactor = 0.75 + rng() * 0.15; // 0.75-0.90 of fund drift
  const benchDailyDrift = dailyDrift * benchDriftFactor;
  const benchDailyVol = dailyVol * (0.85 + rng() * 0.1); // 85-95% of fund vol

  // Correlation between fund and benchmark (0.70 - 0.90)
  const correlation = 0.70 + rng() * 0.20;
  const sqrtOneMinusCorr2 = Math.sqrt(1 - correlation * correlation);

  // Volatility clustering (GARCH-like)
  let currentVol = dailyVol;
  let benchCurrentVol = benchDailyVol;
  const volMeanReversion = 0.05;

  // Cumulative log returns
  let fundLogCum = 0;
  let benchLogCum = 0;

  for (let i = totalCalendarDays; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    // Skip weekends
    const dow = date.getDay();
    if (dow === 0 || dow === 6) continue;

    if (i < totalCalendarDays) {
      // Correlated shocks
      const z1 = normalRandom(rng);
      const z2 = normalRandom(rng);
      const fundShock = z1;
      const benchShock = correlation * z1 + sqrtOneMinusCorr2 * z2;

      // Update volatility (GARCH-like mean reversion)
      currentVol += volMeanReversion * (dailyVol - currentVol) + 0.08 * dailyVol * (Math.abs(fundShock) - 1);
      currentVol = Math.max(currentVol, dailyVol * 0.3);
      currentVol = Math.min(currentVol, dailyVol * 3.0);

      benchCurrentVol += volMeanReversion * (benchDailyVol - benchCurrentVol) + 0.06 * benchDailyVol * (Math.abs(benchShock) - 1);
      benchCurrentVol = Math.max(benchCurrentVol, benchDailyVol * 0.3);
      benchCurrentVol = Math.min(benchCurrentVol, benchDailyVol * 3.0);

      // Daily log returns with drift correction
      const fundDailyReturn = dailyDrift - 0.5 * currentVol * currentVol + currentVol * fundShock;
      const benchDailyReturn = benchDailyDrift - 0.5 * benchCurrentVol * benchCurrentVol + benchCurrentVol * benchShock;

      fundLogCum += fundDailyReturn;
      benchLogCum += benchDailyReturn;
    }

    // Convert log cumulative to percentage
    const fundPct = (Math.exp(fundLogCum) - 1) * 100;
    const benchPct = (Math.exp(benchLogCum) - 1) * 100;

    points.push({
      date: date.toISOString().split("T")[0],
      value: Math.round(fundPct * 100) / 100,
      benchmark: Math.round(benchPct * 100) / 100,
    });
  }

  return points;
}

function buildProductDetail(etf: Instrument): ProductDetailResponse {
  const instrument: InstrumentInfo = {
    id: etf.id.toString(),
    name: etf.name,
    isin: etf.isin,
    ticker: etf.ticker,
    currency: etf.currency,
    assetType: etf.asset_type,
    managementCompanyName: etf.management_company_name,
    benchmarkId: null,
    benchmarkName: etf.management_type === "Active" ? "MSCI ACWI" : "Morningstar Global AI Index",
    inceptionDate: "2024-04-15",
    legalStructure: "UCITS ETF",
    domicile: "Ireland",
    geography: etf.geography,
    focusList: etf.focus_list,
    sriRisk: etf.risk,
    description: etf.management_type === "Active"
      ? `${etf.name} is an actively managed ETF that seeks to identify and invest in companies at the forefront of AI innovation. The fund targets emerging AI leaders across various sectors, leveraging BlackRock's research capabilities to select high-conviction positions.`
      : etf.name.includes("Tech")
      ? `${etf.name} seeks to track the performance of the S&P 500 Information Technology Sector Index. The fund provides exposure to established U.S. technology companies including software, hardware, semiconductors, and IT services.`
      : `${etf.name} seeks to track the performance of an index composed of companies involved in the development, enablement, and application of artificial intelligence technologies. The fund provides diversified exposure to the AI ecosystem through a rules-based, transparent methodology.`,
    nav: 87.42,
    navDate: "2026-03-10",
    ytdRateOfReturn: etf.ytd_rate_of_return,
    rate1Y: etf.rate_1y,
    rate3Ya: etf.rate_3ya,
    rate5Ya: etf.rate_5ya,
    totalExpenseRatio: etf.total_expense_ratio,
    ongoingCharges: etf.total_expense_ratio,
    maxEntryCharge: 0,
    maxExitCharge: 0,
    maxAnnualCharge: etf.management_fee,
    performanceFee: null,
    morningstarCategory: "Sector Equity Technology",
    sfdrClassification: etf.sustainability_article,
    fundSize: 1250000000,
    fundSizeDate: "2026-02-28",
    productType: "ETF",
  };

  const performance: PerformanceData = {
    series: generatePerformanceSeries(36, etf.rate_1y ?? 20, etf.id * 7919 + 1337),
    fundAccumulated: {
      MTD: etf.mtd_rate_of_return,
      M3: etf.rate_3m,
      M6: etf.rate_6m,
      YTD: etf.ytd_rate_of_return,
      Y1: etf.rate_1y,
      Y3A: etf.rate_3ya,
      Y5A: etf.rate_5ya,
      Y10A: null,
      selectedPeriod: null,
    },
    benchmarkAccumulated: null,
    yearlyReturns: [
      { year: "2025", fund: etf.performance_2025, benchmark: (etf.performance_2025 ?? 0) * 0.9 },
      { year: "2024", fund: etf.performance_2024, benchmark: (etf.performance_2024 ?? 0) * 0.9 },
      { year: "2023", fund: etf.performance_2023, benchmark: (etf.performance_2023 ?? 0) * 0.92 },
      { year: "2022", fund: etf.performance_2022, benchmark: (etf.performance_2022 ?? 0) * 0.95 },
    ],
  };

  return {
    instrument,
    performance,
    risks: {
      standardDeviation: { Y1: etf.standard_deviation_1y, Y3: etf.standard_deviation_3y, Y5: etf.standard_deviation_5y, Y10: null },
      downsideDeviation: null,
      maxDrawdown: { Y1: etf.drawdown_1y, Y3: etf.drawdown_3y, Y5: etf.drawdown_5y, Y10: null },
      sharpeRatio: { Y1: etf.sharpe_ratio_1y, Y3: etf.sharpe_ratio_3y, Y5: etf.sharpe_ratio_5y, Y10: null },
      sortinoRatio: null,
      treynorRatio: null,
      alpha: { Y1: etf.alpha_1y, Y3: etf.alpha_3y, Y5: etf.alpha_5y, Y10: null },
      beta: { Y1: etf.beta_1y, Y3: etf.beta_3y, Y5: etf.beta_5y, Y10: null },
      rSquared: null,
      correlation: null,
      var95: null,
      trackingError: null,
      informationRatio: null,
    },
    exposures: {
      country: [
        { name: "United States", weight: 0.62 },
        { name: "Japan", weight: 0.12 },
        { name: "China", weight: 0.08 },
        { name: "Germany", weight: 0.05 },
        { name: "South Korea", weight: 0.04 },
        { name: "Others", weight: 0.09 },
      ],
      equitySector: [
        { name: "Technology", weight: 0.55 },
        { name: "Industrials", weight: 0.22 },
        { name: "Healthcare", weight: 0.12 },
        { name: "Communication Services", weight: 0.06 },
        { name: "Consumer Discretionary", weight: 0.05 },
      ],
      bondSector: [],
      maturity: [],
      creditQuality: [],
      marketCap: [
        { name: "Large Cap", weight: 0.65 },
        { name: "Mid Cap", weight: 0.25 },
        { name: "Small Cap", weight: 0.10 },
      ],
      assetClass: [{ name: "Equity", weight: 1.0 }],
      currency: [
        { name: "USD", weight: 0.68 },
        { name: "JPY", weight: 0.12 },
        { name: "CNY", weight: 0.08 },
        { name: "EUR", weight: 0.07 },
        { name: "Others", weight: 0.05 },
      ],
      top10Positions: [
        { name: "NVIDIA Corp", weight: 0.085 },
        { name: "Microsoft Corp", weight: 0.065 },
        { name: "Alphabet Inc", weight: 0.048 },
        { name: "Taiwan Semiconductor", weight: 0.042 },
        { name: "Meta Platforms", weight: 0.038 },
        { name: "Broadcom Inc", weight: 0.035 },
        { name: "ASML Holding", weight: 0.032 },
        { name: "Tesla Inc", weight: 0.028 },
        { name: "AMD Inc", weight: 0.025 },
        { name: "Intuitive Surgical", weight: 0.022 },
      ],
    },
    documents: [
      { id: "doc1", name: "KID", type: "pdf", documentType: "KID", language: "EN", date: "2026-01-15", url: null },
      { id: "doc2", name: "Factsheet", type: "pdf", documentType: "Factsheet", language: "EN", date: "2026-02-28", url: null },
      { id: "doc3", name: "Prospectus", type: "pdf", documentType: "Prospectus", language: "EN", date: "2025-12-01", url: null },
    ],
  };
}

// Cache of product details keyed by instrument id
const productDetailCache = new Map<string, ProductDetailResponse>();

export function getDemoProductDetail(fundId: string): ProductDetailResponse {
  if (productDetailCache.has(fundId)) {
    return productDetailCache.get(fundId)!;
  }

  const allInstruments = [...DEMO_ETF_INSTRUMENTS, ...DEMO_WAR_HEDGE_INSTRUMENTS];
  const etf = allInstruments.find((e) => e.id.toString() === fundId);
  if (!etf) {
    // Return first ETF as fallback
    const detail = buildProductDetail(DEMO_ETF_INSTRUMENTS[0]);
    productDetailCache.set(fundId, detail);
    return detail;
  }

  const detail = buildProductDetail(etf);
  productDetailCache.set(fundId, detail);
  return detail;
}

// =============================================================================
// Demo user
// =============================================================================

export const DEMO_USER = {
  id: 999,
  username: "David Andrew",
  email: "david.andrew@demo.com",
  role: "viewer" as const,
  isActive: true,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-03-01T00:00:00Z",
};
