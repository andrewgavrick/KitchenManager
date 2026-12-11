import {
  Plugin,
  type WorkspaceLeaf,
} from "obsidian";

import { RecipeRepository } from "./infrastructure/recipe-repository";
import { PlannerRepository } from "./infrastructure/plan-repository";
import { ShoppingRepository } from "./infrastructure/shopping-repository";

import { RecipeService } from "./application/recipe-service";
import { PlannerService } from "./application/planner-service";
import { InventoryService } from "./application/inventory-service";
import { ShoppingService } from "./application/shopping-service";

import { KitchenView, VIEW_TYPE_KITCHEN } from "./ui/KitchenView";
const PLAN_PATH = "План питания.md";

export default class KitchenManagerPlugin extends Plugin {
  async onload(): Promise<void> {
    const recipeRepository = new RecipeRepository(this.app);
    const plannerRepository = new PlannerRepository(this.app);
    const shoppingRepository = new ShoppingRepository(this.app);

    const services = {
      recipes: new RecipeService(recipeRepository),
      planner: new PlannerService(
        plannerRepository,
        recipeRepository,
        shoppingRepository,
      ),
      inventory: new InventoryService(
        shoppingRepository,
        "Покупки.md",
      ),
      shopping: new ShoppingService(
        shoppingRepository,
        "Покупки.md",
      ),
    };

    await services.planner.getPlan(PLAN_PATH);

    this.registerView(
      VIEW_TYPE_KITCHEN,
      (leaf: WorkspaceLeaf) => new KitchenView(leaf, services),
    );

    this.addRibbonIcon(
      "cooking-pot",
      "Open Kitchen Manager",
      () => this.activateView(),
    );

    this.addCommand({
      id: "open-kitchen-manager",
      name: "Open Kitchen Manager",
      callback: () => this.activateView(),
    });
  }

  private async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(
      VIEW_TYPE_KITCHEN,
    );

    if (existing.length > 0) {
      await this.app.workspace.revealLeaf(existing[0]!);
      return;
    }

    const leaf = this.app.workspace.getLeaf("tab");

    await leaf.setViewState({
      type: VIEW_TYPE_KITCHEN,
      active: true,
    });

    await this.app.workspace.revealLeaf(leaf);
  }
}
