
import { calculateShoppingList } from "../domain/calculations";
import type { Meal } from "../domain/meal";
import type { ShoppingIngredient } from "../domain/ingredient";
import type { StockItem } from "../domain/inventory";
import type { MealPlan } from "../infrastructure/plan-repository";
import type { PlannerRepository } from "../infrastructure/plan-repository";
import type { RecipeRepository } from "../infrastructure/recipe-repository";
import type { ShoppingRepository } from "../infrastructure/shopping-repository";

export class PlannerService {
  constructor(
    private readonly plannerRepository: PlannerRepository,
    private readonly recipeRepository: RecipeRepository,
    private readonly shoppingRepository: ShoppingRepository,
  ) {}

  async getPlan(path: string): Promise<MealPlan> {
    return this.plannerRepository.read(path);
  }

  async addMeal(path: string, meal: Meal): Promise<void> {
    const plan = await this.plannerRepository.read(path);

    if (plan.meals.some((item) => item.id === meal.id)) {
      throw new Error(`Meal already exists: ${meal.id}`);
    }

    await this.plannerRepository.updateMeals(path, [
      ...plan.meals,
      meal,
    ]);
  }

  async updateMeal(path: string, updatedMeal: Meal): Promise<void> {
    const plan = await this.plannerRepository.read(path);
    const index = plan.meals.findIndex(
      (meal) => meal.id === updatedMeal.id,
    );

    if (index === -1) {
      throw new Error(`Meal not found: ${updatedMeal.id}`);
    }

    const meals = [...plan.meals];
    meals[index] = updatedMeal;

    await this.plannerRepository.updateMeals(path, meals);
  }

  async removeMeal(path: string, mealId: string): Promise<void> {
    const plan = await this.plannerRepository.read(path);
    const meals = plan.meals.filter((meal) => meal.id !== mealId);

    if (meals.length === plan.meals.length) {
      throw new Error(`Meal not found: ${mealId}`);
    }

    await this.plannerRepository.updateMeals(path, meals);
  }

  async getShoppingList(
    planPath: string,
    shoppingPath: string,
  ): Promise<ShoppingIngredient[]> {
    const [plan, shoppingData] = await Promise.all([
      this.plannerRepository.read(planPath),
      this.shoppingRepository.read(shoppingPath),
    ]);

    const entries = [];

    for (const meal of plan.meals) {
      if (!meal.active) continue;

      const record = await this.recipeRepository.findByPath(meal.recipe);

      if (!record) {
        throw new Error(
          `Recipe not found for meal "${meal.id}": ${meal.recipe}`,
        );
      }

      entries.push({ meal, recipe: record.recipe });
    }

    const stock: StockItem[] = shoppingData.stock;

    return calculateShoppingList(entries, stock);
  }
}
