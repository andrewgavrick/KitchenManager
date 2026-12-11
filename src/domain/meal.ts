import {
  scaleIngredient,
  type ScaledIngredient,
} from "./ingredient";
import type { Recipe } from "./recipe";

export interface Meal {
  id: string;
  date: string;
  slot: string;
  recipe: string;
  servings: number;
  active: boolean;
  note: string;
}

export interface ScaledMeal {
  meal: Meal;
  recipe: Recipe;
  factor: number;
  ingredients: ScaledIngredient[];
}

export function getMealScaleFactor(meal: Meal, recipe: Recipe): number {
  if (!Number.isFinite(recipe.base_servings) || recipe.base_servings <= 0) {
    throw new Error("Recipe base_servings must be greater than zero");
  }

  if (!Number.isFinite(meal.servings) || meal.servings <= 0) {
    throw new Error("Meal servings must be greater than zero");
  }

  return meal.servings / recipe.base_servings;
}

export function scaleMeal(meal: Meal, recipe: Recipe): ScaledMeal {
  const factor = getMealScaleFactor(meal, recipe);

  return {
    meal,
    recipe,
    factor,
    ingredients: recipe.ingredients.map((ingredient) =>
      scaleIngredient(ingredient, factor),
    ),
  };
}
