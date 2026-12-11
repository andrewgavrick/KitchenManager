import type { StockItem } from "../domain/inventory";
import type { ShoppingRepository } from "../infrastructure/shopping-repository";

export class InventoryService {
  constructor(
    private readonly shoppingRepository: ShoppingRepository,
    private readonly shoppingPath: string,
  ) {}

  async getAll(): Promise<StockItem[]> {
    const data = await this.shoppingRepository.read(this.shoppingPath);
    return data.stock;
  }

  async add(item: StockItem): Promise<StockItem[]> {
    this.validate(item);

    const stock = await this.getAll();

    stock.push(item);

    await this.shoppingRepository.updateStock(this.shoppingPath, stock);

    return stock;
  }

  async update(index: number, item: StockItem): Promise<StockItem[]> {
    this.validate(item);

    const stock = await this.getAll();

    if (!Number.isInteger(index) || index < 0 || index >= stock.length) {
      throw new Error(`Invalid stock index: ${index}`);
    }

    stock[index] = item;

    await this.shoppingRepository.updateStock(this.shoppingPath, stock);

    return stock;
  }

  async remove(index: number): Promise<StockItem[]> {
    const stock = await this.getAll();

    if (!Number.isInteger(index) || index < 0 || index >= stock.length) {
      throw new Error(`Invalid stock index: ${index}`);
    }

    stock.splice(index, 1);

    await this.shoppingRepository.updateStock(this.shoppingPath, stock);

    return stock;
  }

  private validate(item: StockItem): void {
    if (!item.product.trim()) {
      throw new Error("Stock product cannot be empty");
    }

    if (!item.unit.trim()) {
      throw new Error("Stock unit cannot be empty");
    }

    if (!Number.isFinite(item.amount) || item.amount < 0) {
      throw new Error("Stock amount must be a non-negative number");
    }
  }
}
