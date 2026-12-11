import type { App } from "obsidian";
import type { StockItem } from "../domain/inventory";
import { VaultRepository } from "./vault-repository";

export interface ShoppingData {
  type: "meal-shopping";
  schema_version: 2;
  plan_path: string;
  stock: StockItem[];
  checked: string[];
}

function isStockItem(value: unknown): value is StockItem {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.product === "string" &&
    typeof item.amount === "number" &&
    Number.isFinite(item.amount) &&
    typeof item.unit === "string"
  );
}

function isShoppingData(
  value: Record<string, unknown>,
): value is Record<string, unknown> & ShoppingData {
  return (
    value.type === "meal-shopping" &&
    value.schema_version === 2 &&
    typeof value.plan_path === "string" &&
    Array.isArray(value.stock) &&
    value.stock.every(isStockItem) &&
    Array.isArray(value.checked) &&
    value.checked.every((item) => typeof item === "string")
  );
}

export class ShoppingRepository {
  private readonly vaultRepository: VaultRepository;

  constructor(private readonly app: App) {
    this.vaultRepository = new VaultRepository(app);
  }

  async read(path: string): Promise<ShoppingData> {
    const frontmatter =
      await this.vaultRepository.readFrontmatter(path);

    if (!isShoppingData(frontmatter)) {
      throw new Error(`Invalid shopping data: ${path}`);
    }

    return {
      type: "meal-shopping",
      schema_version: 2,
      plan_path: frontmatter.plan_path,
      stock: frontmatter.stock,
      checked: frontmatter.checked,
    };
  }

  async updateStock(path: string, stock: StockItem[]): Promise<void> {
    if (!stock.every(isStockItem)) {
      throw new Error("Invalid stock data");
    }

    await this.vaultRepository.updateFrontmatter(
      path,
      (frontmatter) => {
        if (!isShoppingData(frontmatter)) {
          throw new Error(`Invalid shopping data: ${path}`);
        }

        frontmatter.stock = stock;
      },
    );
  }

  async updateChecked(path: string, checked: string[]): Promise<void> {
    if (!checked.every((item) => typeof item === "string")) {
      throw new Error("Invalid checked data");
    }

    await this.vaultRepository.updateFrontmatter(
      path,
      (frontmatter) => {
        if (!isShoppingData(frontmatter)) {
          throw new Error(`Invalid shopping data: ${path}`);
        }

        frontmatter.checked = checked;
      },
    );
  }
}
