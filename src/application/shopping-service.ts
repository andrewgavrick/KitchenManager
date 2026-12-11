import type { ShoppingIngredient } from "../domain/ingredient";
import {
  isShoppingItemChecked,
  toggleShoppingItemChecked,
} from "../domain/shopping";
import type { ShoppingRepository } from "../infrastructure/shopping-repository";

export interface ShoppingListItem {
  ingredient: ShoppingIngredient;
  checked: boolean;
}

export class ShoppingService {
  constructor(
    private readonly shoppingRepository: ShoppingRepository,
    private readonly shoppingPath: string,
  ) {}

  async getItems(
    ingredients: ShoppingIngredient[],
  ): Promise<ShoppingListItem[]> {
    const data = await this.shoppingRepository.read(this.shoppingPath);

    return ingredients.map((ingredient) => ({
      ingredient,
      checked: isShoppingItemChecked(ingredient, data.checked),
    }));
  }

  async toggleItem(ingredient: ShoppingIngredient): Promise<string[]> {
    const data = await this.shoppingRepository.read(this.shoppingPath);

    const checked = toggleShoppingItemChecked(
      ingredient,
      data.checked,
    );

    await this.shoppingRepository.updateChecked(
      this.shoppingPath,
      checked,
    );

    return checked;
  }

  async clearChecks(): Promise<void> {
    await this.shoppingRepository.updateChecked(this.shoppingPath, []);
  }
}
