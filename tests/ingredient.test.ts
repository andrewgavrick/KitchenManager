
import { describe, expect, it } from "vitest";
import {
  scaleIngredient,
  type Ingredient,
} from "../src/domain/ingredient";

const ingredient: Ingredient = {
  id: "i1",
  name: "Молоко 1,5%",
  amount: 500,
  unit: "мл",
  product: "Молоко 1,5%",
  category: "Молочное и яйца",
  shopping: true,
};

describe("scaleIngredient", () => {
  it("scales ingredient quantity", () => {
    expect(scaleIngredient(ingredient, 2).scaledAmount).toBe(1000);
  });

  it("does not mutate the original ingredient", () => {
    scaleIngredient(ingredient, 2);

    expect(ingredient.amount).toBe(500);
  });

  it("preserves ingredient metadata", () => {
    const result = scaleIngredient(ingredient, 1.5);

    expect(result).toMatchObject({
      id: "i1",
      product: "Молоко 1,5%",
      unit: "мл",
      scaledAmount: 750,
    });
  });

  it("rejects negative scaling factors", () => {
    expect(() => scaleIngredient(ingredient, -1)).toThrow();
  });

  it("rejects non-finite scaling factors", () => {
    expect(() => scaleIngredient(ingredient, Infinity)).toThrow();
  });
});
