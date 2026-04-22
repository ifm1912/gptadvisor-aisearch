import { brands } from "./brands";

const brandId = process.env.NEXT_PUBLIC_BRAND ?? "myinvestor";
export const brandConfig = brands[brandId] ?? brands.myinvestor;
