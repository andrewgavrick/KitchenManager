
import {
  scaleIngredient,
  type Ingredient,
  type ScaledIngredient,
} from "./ingredient";

export type RecipeScaleMode = "servings" | "main";

export interface Recipe {
  type: "recipe";
  schema_version: 2;
  base_servings: number;
  servings: number;
  scale_by: RecipeScaleMode;
  main_ingredient: string;
  main_amount: number;
  time_minutes?: number;
  equipment?: string;
  ingredients: Ingredient[];
}

export interface ScaledRecipe {
  recipe: Recipe;
  factor: number;
  ingredients: ScaledIngredient[];
}

export function getRecipeScaleFactor(recipe: Recipe): number {
  if (recipe.scale_by === "servings") {
    if (recipe.base_servings <= 0) {
      throw new Error("Recipe base_servings must be greater than zero");
    }

    return recipe.servings / recipe.base_servings;
  }

  const mainIngredient = recipe.ingredients.find(
    (ingredient) => ingredient.id === recipe.main_ingredient,
  );

  if (!mainIngredient) {
    throw new Error(
      `Main ingredient not found: ${recipe.main_ingredient}`,
    );
  }

  if (typeof mainIngredient.amount !== "number" || mainIngredient.amount <= 0) {
    throw new Error("Main ingredient must have a positive numeric amount");
  }

  if (recipe.main_amount < 0 || !Number.isFinite(recipe.main_amount)) {
    throw new Error("Invalid main ingredient target amount");
  }

  return recipe.main_amount / mainIngredient.amount;
}

export function scaleRecipe(recipe: Recipe): ScaledRecipe {
  const factor = getRecipeScaleFactor(recipe);

  return {
    recipe,
    factor,
    ingredients: recipe.ingredients.map((ingredient) =>
      scaleIngredient(ingredient, factor),
    ),
  };
}
