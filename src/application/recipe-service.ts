
import type { RecipeRecord } from "../infrastructure/recipe-repository";
import type { RecipeRepository } from "../infrastructure/recipe-repository";
import { scaleRecipe, type ScaledRecipe } from "../domain/recipe";

export class RecipeService {
  constructor(private readonly repository: RecipeRepository) {}

  async getAll(): Promise<RecipeRecord[]> {
    return this.repository.findAll();
  }

  async getByPath(path: string): Promise<RecipeRecord | null> {
    return this.repository.findByPath(path);
  }

  async getScaled(path: string): Promise<ScaledRecipe | null> {
    const record = await this.repository.findByPath(path);

    if (!record) {
      return null;
    }

    return scaleRecipe(record.recipe);
  }

  async getContent(path: string): Promise<string> {
    return this.repository.readContent(path);
  }

  async updateScale(
    path: string,
    scale: {
      scale_by: "servings" | "main";
      servings: number;
      main_amount: number;
    },
  ): Promise<void> {
    return this.repository.updateScale(path, scale);
  }
}
