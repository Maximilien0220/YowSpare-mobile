import { useMemo } from "react";
import { useLevels, useLocations, useProducts } from "./api";
import { buildStockLines } from "./rules";

export const useStockLines = () => {
  const products = useProducts();
  const levels = useLevels();
  const locations = useLocations();
  const lines = useMemo(
    () => buildStockLines(products.data ?? [], levels.data, locations.data),
    [products.data, levels.data, locations.data],
  );
  const refresh = () => Promise.all([products.refetch(), levels.refetch(), locations.refetch()]);
  return { lines, products, levels, refresh };
};
