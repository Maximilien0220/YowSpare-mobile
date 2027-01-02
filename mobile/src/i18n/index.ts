import { KernelApiError, NO_RESPONSE } from "@/kernel/kernelClient";
import { usePreferences } from "@/theme/preferences";
import { en } from "./en";
import { fr, type TextKey as FieldKey } from "./fr";
import { gestionEn, gestionFr, type GestionKey } from "./gestion";

export type TextKey = FieldKey | GestionKey;
type Values = Record<string, string | number>;
export type Translate = (key: TextKey, values?: Values) => string;

const translator =
  (texts: Record<TextKey, string>): Translate =>
  (key, values = {}) =>
    texts[key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ""));

const translators = { fr: translator({ ...fr, ...gestionFr }), en: translator({ ...en, ...gestionEn }) };

export const useText = () => {
  const lang = usePreferences((state) => state.lang);
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const t = translators[lang];
  const format = {
    number: (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value),
    date: (value: string) => new Date(value).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }),
    day: (value: string) => new Date(value).toLocaleDateString(locale, { day: "numeric", month: "short" }),
    dateTime: (value: string) =>
      value.length === 10 ? new Date(value).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) :
      new Date(value).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
    time: (value: number) => new Date(value).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }),
  };
  return { t, lang, format };
};

export const errorText = (t: Translate, error: unknown) => {
  if (!(error instanceof KernelApiError)) return t("error.unknown");
  if (error.code === "TIMEOUT") return t("error.timeout");
  if (error.status === NO_RESPONSE || error.status >= 502) return t("error.network");
  if (error.status === 401) return t("error.expired");
  if (error.status === 429) return t("error.quota");
  if (error.isMissingRoute) return t("error.notOpen");
  // Pour le plan, un droit manquant ou une donnée refusée, le noyau explique lui-même la cause.
  if (error.message) return error.message;
  if (error.status === 402) return t("error.plan");
  if (error.status === 403) return t("error.forbidden");
  return t("error.unknown");
};

/** Un état inconnu de l'application s'affiche tel que le noyau le donne. */
export const statusText = (t: Translate, group: "request" | "order", status: string) => {
  const key = `${group}.status.${status}`;
  return key in fr ? t(key as TextKey) : status;
};
