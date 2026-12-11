import { describe, expect, it } from "vitest";
import { calculateShoppingList } from "../src/domain/calculations";
import type { Meal } from "../src/domain/meal";
import type { Recipe } from "../src/domain/recipe";
import type { StockItem } from "../src/domain/inventory";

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
    {
      id: "i2",
      name: "Соль",
      amount: 5,
      unit: "г",
      product: "Соль",
      category: "Бакалея",
      shopping: false,
    },
  ],
};

function createMeal(id: string, servings: number, active = true): Meal {
  return {
    id,
    date: "2026-12-11",
    slot: "Ужин",
    recipe: "Блины.md",
    servings,
    active,
    note: "",
  };
}

describe("calculateShoppingList", () => {
  it("calculates ingredients for active meals", () => {
    const result = calculateShoppingList([
      { meal: createMeal("1", 8), recipe },
    ]);

    expect(result).toEqual([
      {
        product: "Мука",
        category: "Крупы",
        amount: 400,
        unit: "г",
      },
      {
        product: "Молоко",
        category: "Молочное",
        amount: 1000,
        unit: "мл",
      },
    ]);
  });

  it("ignores inactive meals", () => {
    const result = calculateShoppingList([
      { meal: createMeal("1", 8, false), recipe },
    ]);

    expect(result).toEqual([]);
  });

  it("aggregates ingredients from multiple meals", () => {
    const result = calculateShoppingList([
      { meal: createMeal("1", 4), recipe },
      { meal: createMeal("2", 8), recipe },
    ]);

    expect(result).toContainEqual({
      product: "Мука",
      category: "Крупы",
      amount: 600,
      unit: "г",
    });

    expect(result).toContainEqual({
      product: "Молоко",
      category: "Молочное",
      amount: 1500,
      unit: "мл",
    });
  });

  it("subtracts stock from the aggregated shopping list", () => {
    const stock: StockItem[] = [
      { product: "Мука", amount: 0.5, unit: "кг" },
    ];

    const result = calculateShoppingList(
      [{ meal: createMeal("1", 8), recipe }],
      stock,
    );

    expect(result).toEqual([
      {
        product: "Молоко",
        category: "Молочное",
        amount: 1000,
        unit: "мл",
      },
    ]);
  });

  it("does not modify the recipe or stock", () => {
    const stock: StockItem[] = [
      { product: "Мука", amount: 0.5, unit: "кг" },
    ];

    calculateShoppingList(
      [{ meal: createMeal("1", 8), recipe }],
      stock,
    );

    expect(recipe.ingredients[0]!.amount).toBe(200);
    expect(stock[0]!.amount).toBe(0.5);
  });

  it("returns an empty list for an empty plan", () => {
    expect(calculateShoppingList([])).toEqual([]);
  });
});
