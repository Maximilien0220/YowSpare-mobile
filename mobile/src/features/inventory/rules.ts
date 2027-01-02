import type { StockLine } from "@/features/stock/rules";

/** Un comptage de zéro est valable, contrairement à un mouvement. */
export const parseCount = (text: string) => {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(value) && value >= 0 ? value : null;
};

/** Le mouvement qui ramène le stock à la quantité comptée, ou null si tout concorde. */
export const adjustmentOf = (expected: number, counted: number): { type: "IN" | "OUT"; quantity: number } | null => {
  const gap = Number((counted - expected).toFixed(4));
  return gap === 0 ? null : { type: gap > 0 ? "IN" : "OUT", quantity: Math.abs(gap) };
};

/** L'ordre des rayons, pour compter sans revenir sur ses pas. Les pièces sans place viennent à la fin. */
export const byShelf = (lines: StockLine[]) =>
  [...lines].sort(
    (a, b) => Number(!a.bin) - Number(!b.bin) || (a.bin ?? "").localeCompare(b.bin ?? "", undefined, { numeric: true }),
  );
