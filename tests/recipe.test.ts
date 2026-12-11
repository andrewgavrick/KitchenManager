
import { describe, expect, it } from "vitest";
import {
  getRecipeScaleFactor,
  scaleRecipe,
  type Recipe,
} from "../src/domain/recipe";

const recipe: Recipe = {
  type: "recipe",
  schema_version: 2,
  base_servings: 4,
  servings: 8,
  scale_by: "servings",
  main_ingredient: "main",
  main_amount: 500,
  ingredients: [
    {
      id: "main",
      name: "Мука",
      amount: 200,
      unit: "г",
      product: "Мука пшеничная",
      category: "Крупы, макароны и выпечка",
      shopping: true,
    },
    {
      id: "i1",
      name: "Молоко",
      amount: 500,
      unit: "мл",
      product: "Молоко",
      category: "Молочное и яйца",
      shopping: true,
    },
  ],
};

describe("getRecipeScaleFactor", () => {
  it("calculates factor by servings", () => {
    expect(getRecipeScaleFactor(recipe)).toBe(2);
  });

  it("calculates factor by main ingredient", () => {
    const mainScaledRecipe = {
      ...recipe,
      scale_by: "main" as const,
      main_amount: 500,
    };

    expect(getRecipeScaleFactor(mainScaledRecipe)).toBe(2.5);
  });

  it("rejects zero base servings", () => {
    expect(() =>
      getRecipeScaleFactor({ ...recipe, base_servings: 0 }),
    ).toThrow();
  });

  it("rejects missing main ingredient", () => {
    expect(() =>
      getRecipeScaleFactor({
        ...recipe,
        scale_by: "main",
        main_ingredient: "missing",
      }),
    ).toThrow();
  });

  it("rejects zero main ingredient amount", () => {
    const invalidRecipe = {
      ...recipe,
      scale_by: "main" as const,
      ingredients: recipe.ingredients.map((ingredient) => ({
        ...ingredient,
        amount: 0,
      })),
    };

    expect(() => getRecipeScaleFactor(invalidRecipe)).toThrow();
  });
});

describe("scaleRecipe", () => {
  it("scales all ingredients", () => {
    const result = scaleRecipe(recipe);

    expect(result.factor).toBe(2);
    expect(result.ingredients.map((item) => item.scaledAmount)).toEqual([
      400,
      1000,
    ]);
  });

  it("does not mutate original recipe ingredients", () => {
    scaleRecipe(recipe);

    expect(recipe.ingredients).toMatchObject([
      { amount: 200 },
      { amount: 500 },
    ]);
  });
});
