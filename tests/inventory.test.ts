import { describe, expect, it } from "vitest";
import { subtractStock, type StockItem } from "../src/domain/inventory";
import type { ShoppingIngredient } from "../src/domain/ingredient";

const shopping: ShoppingIngredient[] = [
  {
    product: "Мука",
    category: "Крупы",
    amount: 1500,
    unit: "г",
  },
  {
    product: "Молоко 1,5%",
    category: "Молочное",
    amount: 2000,
    unit: "мл",
  },
];

describe("subtractStock", () => {
  it("subtracts available stock from shopping needs", () => {
    const stock: StockItem[] = [
      { product: "Мука", amount: 0.5, unit: "кг" },
      { product: "Молоко 1,5%", amount: 500, unit: "мл" },
    ];

    expect(subtractStock(shopping, stock)).toEqual([
      {
        product: "Мука",
        category: "Крупы",
        amount: 1000,
        unit: "г",
      },
      {
        product: "Молоко 1,5%",
        category: "Молочное",
        amount: 1500,
        unit: "мл",
      },
    ]);
  });

  it("does not produce negative amounts", () => {
    const stock: StockItem[] = [
      { product: "Мука", amount: 2, unit: "кг" },
    ];

    const result = subtractStock(shopping, stock);

    expect(result[0]!.amount).toBe(0);
  });

  it("does not subtract stock of another product", () => {
    const stock: StockItem[] = [
      { product: "Мука ржаная", amount: 1, unit: "кг" },
    ];

    const result = subtractStock(shopping, stock);

    expect(result[0]!.amount).toBe(1500);
  });

  it("does not subtract incompatible units", () => {
    const stock: StockItem[] = [
      { product: "Мука", amount: 500, unit: "мл" },
    ];

    const result = subtractStock(shopping, stock);

    expect(result[0]!.amount).toBe(1500);
  });

  it("does not mutate the original stock or shopping list", () => {
    const stock: StockItem[] = [
      { product: "Мука", amount: 0.5, unit: "кг" },
    ];

    subtractStock(shopping, stock);

    expect(stock[0]!.amount).toBe(0.5);
    expect(shopping[0]!.amount).toBe(1500);
  });
});
