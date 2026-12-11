import type { ShoppingIngredient } from "./ingredient";
import { convertToBaseUnit } from "./units";

export interface StockItem {
  product: string;
  amount: number;
  unit: string;
}

function normalizeProduct(product: string): string {
  return product.trim().toLowerCase();
}

export function subtractStock(
  shopping: readonly ShoppingIngredient[],
  stock: readonly StockItem[],
): ShoppingIngredient[] {
  const stockAmounts = new Map<string, number>();

  for (const item of stock) {
    const normalizedProduct = normalizeProduct(item.product);
    const converted = convertToBaseUnit(item.amount, item.unit);
    const key = `${normalizedProduct}\0${converted.unit}`;

    stockAmounts.set(
      key,
      (stockAmounts.get(key) ?? 0) + converted.amount,
    );
  }

  return shopping.map((item) => {
    const converted = convertToBaseUnit(item.amount, item.unit);
    const key = `${normalizeProduct(item.product)}\0${converted.unit}`;
    const available = stockAmounts.get(key) ?? 0;
    const remaining = Math.max(0, converted.amount - available);

    stockAmounts.set(key, Math.max(0, available - converted.amount));

    return {
      ...item,
      amount: remaining,
      unit: converted.unit,
    };
  });
}
