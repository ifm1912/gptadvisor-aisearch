import { useBrand } from "@/lib/brand";
import { es } from "./es";
import { en } from "./en";

export type TranslationKey = keyof typeof es;

const dictionaries = { es, en } as const;

/**
 * React hook for translating UI strings based on the active brand locale.
 *
 * Usage:
 *   const { t, lang } = useTranslation();
 *   <p>{t("search.placeholder")}</p>
 */
export function useTranslation() {
  const { config } = useBrand();
  const lang = (config.metadata.locale === "en" ? "en" : "es") as keyof typeof dictionaries;
  const dict = dictionaries[lang];

  function t(key: TranslationKey): string {
    return dict[key] ?? es[key] ?? key;
  }

  return { t, lang };
}

/**
 * Non-React translation function for config files, utils, etc.
 *
 * Usage:
 *   const t = getTranslation("en");
 *   t("table.name") // "Name"
 */
export function getTranslation(lang: string = "es") {
  const dict = dictionaries[lang as keyof typeof dictionaries] ?? es;
  return (key: TranslationKey): string => dict[key] ?? es[key] ?? key;
}
