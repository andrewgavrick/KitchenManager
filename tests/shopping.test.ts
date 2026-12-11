import { describe, expect, it } from "vitest";
import { aggregateShoppingIngredients } from "../src/domain/shopping";
import type { ScaledIngredient } from "../src/domain/ingredient";

const ingredients: ScaledIngredient[] = [
  {
    id: "i1",
    name: "Мука",
    amount: 200,
    scaledAmount: 400,
    unit: "г",
    product: "Мука пшеничная",
    category: "Крупы",
    shopping: true,
  },
  {
    id: "i2",
    name: "Мука",
    amount: 0.5,
    scaledAmount: 0.5,
    unit: "кг",
    product: "Мука пшеничная",
    category: "Крупы",
    shopping: true,
  },
  {
    id: "i3",
    name: "Молоко",
    amount: 500,
    scaledAmount: 1000,
    unit: "мл",
    product: "Молоко 1,5%",
    category: "Молочное",
    shopping: true,
  },
  {
    id: "i4",
    name: "Молоко",
    amount: 500,
    scaledAmount: 500,
    unit: "мл",
    product: "Молоко 1,5%",
    category: "Молочное",
    shopping: true,
  },
  {
    id: "i5",
    name: "Соль",
    amount: 5,
    scaledAmount: 10,
    unit: "г",
    product: "Соль",
    category: "Бакалея",
    shopping: false,
  },
];

describe("aggregateShoppingIngredients", () => {
  it("aggregates ingredients with the same product", () => {
    const result = aggregateShoppingIngredients(ingredients);

    expect(result).toContainEqual({
      product: "Мука пшеничная",
      category: "Крупы",
      amount: 900,
      unit: "г",
    });

    expect(result).toContainEqual({
      product: "Молоко 1,5%",
      category: "Молочное",
      amount: 1500,
      unit: "мл",
    });
  });

  it("normalizes product names for matching", () => {
    const result = aggregateShoppingIngredients([
      { ...ingredients[0]!, product: "  Мука пшеничная " },
      { ...ingredients[1]!, product: "мука пшеничная" },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]!.amount).toBe(900);
  });

  it("does not aggregate incompatible units", () => {
    const result = aggregateShoppingIngredients([
      { ...ingredients[0]!, unit: "г", scaledAmount: 200 },
      { ...ingredients[0]!, unit: "мл", scaledAmount: 200 },
    ]);

    expect(result).toHaveLength(2);
  });

  it("excludes ingredients with shopping false", () => {
    const result = aggregateShoppingIngredients([
      ingredients[4]!,
    ]);

    expect(result).toHaveLength(0);
  });

  it("returns an empty array for empty input", () => {
    expect(aggregateShoppingIngredients([])).toEqual([]);
  });
});
