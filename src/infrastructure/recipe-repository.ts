import type { App } from "obsidian";
import type { Recipe } from "../domain/recipe";
import { VaultRepository } from "./vault-repository";

export interface RecipeRecord {
  path: string;
  recipe: Recipe;
}

function isRecipe(value: Record<string, unknown>): value is Record<string, unknown> & Recipe {
  return (
    value.type === "recipe" &&
    value.schema_version === 2 &&
    typeof value.base_servings === "number" &&
    typeof value.servings === "number" &&
    (value.scale_by === "main" || value.scale_by === "servings") &&
    typeof value.main_ingredient === "string" &&
    typeof value.main_amount === "number" &&
    Array.isArray(value.ingredients)
  );
}

export class RecipeRepository {
  private readonly vaultRepository: VaultRepository;

  constructor(private readonly app: App) {
    this.vaultRepository = new VaultRepository(app);
  }

  async findAll(): Promise<RecipeRecord[]> {
    const files = this.app.vault.getMarkdownFiles();
    const recipes: RecipeRecord[] = [];

    for (const file of files) {
      const frontmatter = await this.vaultRepository.readFrontmatter(file.path);

      if (frontmatter.type !== "recipe") {
        continue;
      }

      if (!isRecipe(frontmatter)) {
        throw new Error(`Invalid recipe data in: ${file.path}`);
      }

      recipes.push({
        path: file.path,
        recipe: frontmatter,
      });
    }

    return recipes.sort((a, b) =>
      a.path.localeCompare(b.path, "ru"),
    );
  }

  async findByPath(path: string): Promise<RecipeRecord | null> {
    const frontmatter = await this.vaultRepository.readFrontmatter(path);

    if (frontmatter.type !== "recipe") {
      return null;
    }

    if (!isRecipe(frontmatter)) {
      throw new Error(`Invalid recipe data in: ${path}`);
    }

    return {
      path,
      recipe: frontmatter,
    };
  }

  async readContent(path: string): Promise<string> {
    return this.vaultRepository.readContent(path);
  }

  async updateScale(
    path: string,
    scale: {
      scale_by: Recipe["scale_by"];
      servings: number;
      main_amount: number;
    },
  ): Promise<void> {
    if (!Number.isInteger(scale.servings) || scale.servings < 1) {
      throw new Error("Servings must be a positive integer");
    }

    if (!Number.isFinite(scale.main_amount) || scale.main_amount <= 0) {
      throw new Error("Main ingredient amount must be greater than zero");
    }

    await this.vaultRepository.updateFrontmatter(path, (frontmatter) => {
      if (frontmatter.type !== "recipe") {
        throw new Error(`Not a recipe: ${path}`);
      }

      frontmatter.scale_by = scale.scale_by;
      frontmatter.servings = scale.servings;
      frontmatter.main_amount = scale.main_amount;
    });
  }
}
