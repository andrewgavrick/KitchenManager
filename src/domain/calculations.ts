import type { Meal } from "./meal";
import { scaleMeal } from "./meal";
import type { Recipe } from "./recipe";
import type { ShoppingIngredient } from "./ingredient";
import { aggregateShoppingIngredients } from "./shopping";
import { subtractStock, type StockItem } from "./inventory";

export interface MealPlanEntry {
  meal: Meal;
  recipe: Recipe;
}

export function calculateShoppingList(
  entries: readonly MealPlanEntry[],
  stock: readonly StockItem[] = [],
): ShoppingIngredient[] {
  const ingredients = entries
    .filter(({ meal }) => meal.active)
    .flatMap(({ meal, recipe }) => scaleMeal(meal, recipe).ingredients);

  return subtractStock(
    aggregateShoppingIngredients(ingredients),
    stock,
  ).filter((item) => item.amount > 0);
}
