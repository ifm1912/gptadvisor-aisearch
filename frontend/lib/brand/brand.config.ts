import { brands } from "./brands";

const brandId = process.env.NEXT_PUBLIC_BRAND ?? "santander";

export const brandConfig = brands[brandId] ?? brands.santander;
