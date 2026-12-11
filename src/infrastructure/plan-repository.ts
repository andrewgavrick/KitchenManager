import type { App } from "obsidian";
import type { Meal } from "../domain/meal";
import { VaultRepository } from "./vault-repository";

export interface MealPlan {
  type: "meal-plan";
  schema_version: 2;
  meals: Meal[];
}

function isMeal(value: unknown): value is Meal {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const meal = value as Record<string, unknown>;

  return (
    typeof meal.id === "string" &&
    typeof meal.date === "string" &&
    typeof meal.slot === "string" &&
    typeof meal.recipe === "string" &&
    typeof meal.servings === "number" &&
    typeof meal.active === "boolean" &&
    typeof meal.note === "string"
  );
}

function isMealPlan(value: Record<string, unknown>): boolean {
  return (
    value.type === "meal-plan" &&
    value.schema_version === 2 &&
    Array.isArray(value.meals) &&
    value.meals.every(isMeal)
  );
}

export class PlannerRepository {
  private readonly vaultRepository: VaultRepository;

  constructor(private readonly app: App) {
    this.vaultRepository = new VaultRepository(app);
  }

  async read(path: string): Promise<MealPlan> {
    const frontmatter =
      await this.vaultRepository.readFrontmatter(path);

    if (!isMealPlan(frontmatter)) {
      throw new Error(`Invalid meal plan: ${path}`);
    }

    return {
      type: "meal-plan",
      schema_version: 2,
      meals: frontmatter.meals as Meal[],
    };
  }

  async updateMeals(path: string, meals: Meal[]): Promise<void> {
    if (!meals.every(isMeal)) {
      throw new Error("Invalid meal data");
    }

    await this.vaultRepository.updateFrontmatter(
      path,
      (frontmatter) => {
        if (!isMealPlan(frontmatter)) {
          throw new Error(`Invalid meal plan: ${path}`);
        }

        frontmatter.meals = meals;
      },
    );
  }
}
