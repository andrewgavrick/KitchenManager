import { ItemView, type WorkspaceLeaf } from "obsidian";
import { render } from "preact";
import type { RecipeService } from "../application/recipe-service";
import type { PlannerService } from "../application/planner-service";
import type { InventoryService } from "../application/inventory-service";
import type { ShoppingService } from "../application/shopping-service";
import { KitchenApp } from "./KitchenApp";

export const VIEW_TYPE_KITCHEN = "kitchen-manager-view";

export interface KitchenServices {
  recipes: RecipeService;
  planner: PlannerService;
  inventory: InventoryService;
  shopping: ShoppingService;
}

export class KitchenView extends ItemView {
  constructor(
    leaf: WorkspaceLeaf,
    private readonly services: KitchenServices,
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_KITCHEN;
  }

  getDisplayText(): string {
    return "Kitchen Manager";
  }

  getIcon(): string {
    return "cooking-pot";
  }

  async onOpen(): Promise<void> {
    render(
      <KitchenApp services={this.services} />,
      this.contentEl,
    );
  }

  async onClose(): Promise<void> {
    render(null, this.contentEl);
  }
}
