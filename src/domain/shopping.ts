import type { ScaledIngredient, ShoppingIngredient } from "./ingredient";
import { convertToBaseUnit, normalizeUnit } from "./units";

function normalizeProduct(product: string): string {
  return product.trim().toLowerCase();
}

export function aggregateShoppingIngredients(
  ingredients: readonly ScaledIngredient[],
): ShoppingIngredient[] {
  const aggregated = new Map<string, ShoppingIngredient>();
  for (const ingredient of ingredients) {
    if (!ingredient.shopping) continue;
    if (typeof ingredient.scaledAmount !== "number") continue;
    if (!ingredient.unit) continue;

    const normalizedProduct = normalizeProduct(ingredient.product);
    const converted = convertToBaseUnit(
      ingredient.scaledAmount,
      ingredient.unit,
    );

    const key = `${normalizedProduct}\0${converted.unit}`;
    const existing = aggregated.get(key);

    if (existing) {
      existing.amount += converted.amount;
      continue;
    }

    aggregated.set(key, {
      product: ingredient.product.trim(),
      category: ingredient.category,
      amount: converted.amount,
      unit: converted.unit,
    });
  }

  return Array.from(aggregated.values());
}

export function serializeShoppingCheck(item: ShoppingIngredient): string {
  const productKey = JSON.stringify([
    normalizeProduct(item.product),
    normalizeUnit(item.unit),
  ]);

  return JSON.stringify([productKey, item.amount]);
}

export function isShoppingItemChecked(
  item: ShoppingIngredient,
  checked: readonly string[],
): boolean {
  return checked.includes(serializeShoppingCheck(item));
}

export function toggleShoppingItemChecked(
  item: ShoppingIngredient,
  checked: readonly string[],
): string[] {
  const value = serializeShoppingCheck(item);

  if (checked.includes(value)) {
    return checked.filter((entry) => entry !== value);
  }

  return [...checked, value];
}
