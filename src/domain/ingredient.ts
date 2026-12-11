export interface Ingredient {
  id: string;
  name: string;
  amount?: number;
  text?: string;
  unit?: string;
  product: string;
  category: string;
  shopping: boolean;
}

export interface ScaledIngredient extends Ingredient {
  scaledAmount?: number;
}

export interface ShoppingIngredient {
  product: string;
  category: string;
  amount: number;
  unit: string;
}

export function scaleIngredient(
  ingredient: Ingredient,
  factor: number,
): ScaledIngredient {
  if (!Number.isFinite(factor) || factor < 0) {
    throw new Error(`Invalid scaling factor: ${factor}`);
  }

  if (typeof ingredient.amount !== "number") {
    return { ...ingredient };
  }

  return {
    ...ingredient,
    scaledAmount: ingredient.amount * factor,
  };
}
