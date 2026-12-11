import { describe, expect, it } from "vitest";
import {
  isShoppingItemChecked,
  serializeShoppingCheck,
  toggleShoppingItemChecked,
} from "../src/domain/shopping";
import type { ShoppingIngredient } from "../src/domain/ingredient";

const item: ShoppingIngredient = {
  product: "Лук репчатый",
  category: "Овощи",
  amount: 900,
  unit: "г",
};

describe("shopping checks", () => {
  it("preserves the existing serialized format", () => {
    expect(serializeShoppingCheck(item)).toBe(
      '["[\\"лук репчатый\\",\\"г\\"]",900]',
    );
  });

  it("recognizes checked items", () => {
    const checked = [serializeShoppingCheck(item)];

    expect(isShoppingItemChecked(item, checked)).toBe(true);
    expect(isShoppingItemChecked(item, [])).toBe(false);
  });

  it("adds a check", () => {
    expect(toggleShoppingItemChecked(item, [])).toEqual([
      serializeShoppingCheck(item),
    ]);
  });

  it("removes an existing check", () => {
    const checked = [serializeShoppingCheck(item)];

    expect(toggleShoppingItemChecked(item, checked)).toEqual([]);
  });

  it("does not remove unrelated checks", () => {
    const checked = ["old-check", serializeShoppingCheck(item)];

    expect(toggleShoppingItemChecked(item, checked)).toEqual(["old-check"]);
  });

  it("invalidates a check when the amount changes", () => {
    const checked = [serializeShoppingCheck(item)];

    const changedItem = { ...item, amount: 1000 };

    expect(isShoppingItemChecked(changedItem, checked)).toBe(false);
  });

  it("invalidates a check when the unit changes", () => {
    const checked = [serializeShoppingCheck(item)];

    const changedItem = { ...item, unit: "кг" };

    expect(isShoppingItemChecked(changedItem, checked)).toBe(false);
  });
});
