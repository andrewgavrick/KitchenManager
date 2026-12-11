import { describe, expect, it } from "vitest";
import { getMealScaleFactor, scaleMeal, type Meal } from "../src/domain/meal";
import type { Recipe } from "../src/domain/recipe";

const recipe: Recipe = {
  type: "recipe",
  schema_version: 2,
  base_servings: 4,
  servings: 4,
  scale_by: "main",
  main_ingredient: "main",
  main_amount: 500,
  ingredients: [
    {
      id: "main",
      name: "Мука",
      amount: 200,
      unit: "г",
      product: "Мука",
      category: "Крупы",
      shopping: true,
    },
    {
      id: "i1",
      name: "Молоко",
      amount: 500,
      unit: "мл",
      product: "Молоко",
      category: "Молочное",
      shopping: true,
    },
  ],
};

const meal: Meal = {
  id: "meal-1",
  date: "2026-12-11",
  slot: "Ужин",
  recipe: "Блины.md",
  servings: 8,
  active: true,
  note: "",
};

describe("getMealScaleFactor", () => {
  it("calculates factor from meal servings and recipe base servings", () => {
    expect(getMealScaleFactor(meal, recipe)).toBe(2);
  });

  it("does not use the recipe's current scaling settings", () => {
    const customizedRecipe: Recipe = {
      ...recipe,
      servings: 10,
      main_amount: 1000,
    };

    expect(getMealScaleFactor(meal, customizedRecipe)).toBe(2);
  });

  it("rejects zero base servings", () => {
    expect(() =>
      getMealScaleFactor(meal, { ...recipe, base_servings: 0 }),
    ).toThrow();
  });

  it("rejects zero meal servings", () => {
    expect(() =>
      getMealScaleFactor({ ...meal, servings: 0 }, recipe),
    ).toThrow();
  });

  it("rejects invalid meal servings", () => {
    expect(() =>
      getMealScaleFactor({ ...meal, servings: Number.NaN }, recipe),
    ).toThrow();
  });
});

describe("scaleMeal", () => {
  it("scales ingredients using meal servings", () => {
    const result = scaleMeal(meal, recipe);

    expect(result.factor).toBe(2);
    expect(result.ingredients).toMatchObject([
      { scaledAmount: 400 },
      { scaledAmount: 1000 },
    ]);
  });

  it("preserves the original recipe ingredient amounts", () => {
    scaleMeal(meal, recipe);

    expect(recipe.ingredients).toMatchObject([
      { amount: 200 },
      { amount: 500 },
    ]);
  });
});
