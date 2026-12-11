
import { useState } from "preact/hooks";
import { Dashboard } from "./pages/Dashboard";
import { Recipes } from "./pages/Recipes";
import { RecipeDetails } from "./pages/RecipeDetails";
import { Planner } from "./pages/Planner";
import { Shopping } from "./pages/Shopping";
import { Inventory } from "./pages/Inventory";
import type { KitchenServices } from "./KitchenView";

type Page =
  | "dashboard"
  | "recipes"
  | "planner"
  | "shopping"
  | "inventory";

interface NavigationItem {
  id: Page;
  label: string;
}

const navigation: NavigationItem[] = [
  { id: "dashboard", label: "Обзор" },
  { id: "recipes", label: "Рецепты" },
  { id: "planner", label: "План" },
  { id: "shopping", label: "Покупки" },
  { id: "inventory", label: "Запасы" },
];

interface KitchenAppProps {
  services: KitchenServices;
}

export function KitchenApp({ services }: KitchenAppProps) {
  const [activePage, setActivePage] = useState<Page>("dashboard");
  const [selectedRecipePath, setSelectedRecipePath] = useState<string | null>(null);

  const pageTitles: Record<Page, string> = {
    dashboard: "Обзор",
    recipes: "Рецепты",
    planner: "План питания",
    shopping: "Список покупок",
    inventory: "Запасы",
  };

  return (
    <div className="kitchen">
      <header className="kitchen__header">
        <h1 className="kitchen__title">Kitchen Manager</h1>
      </header>

      <nav className="kitchen__navigation">
        {navigation.map((item) => (
          <button
            key={item.id}
            className={`kitchen__nav-item ${
              activePage === item.id
                ? "kitchen__nav-item--active"
                : ""
            }`}
            onClick={() => {
              setActivePage(item.id);
              setSelectedRecipePath(null);
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <main className="kitchen__content">
        {activePage === "recipes" && selectedRecipePath ? (
          <RecipeDetails
            service={services.recipes}
            path={selectedRecipePath}
            onBack={() => setSelectedRecipePath(null)}
          />
        ) : (
          <>
            <h2>{pageTitles[activePage]}</h2>
            <PageContent
              page={activePage}
              services={services}
              onSelectRecipe={setSelectedRecipePath}
            />
          </>
        )}
      </main>
    </div>
  );
}

interface PageContentProps {
  page: Page;
  services: KitchenServices;
  onSelectRecipe: (path: string) => void;
}

function PageContent({
  page,
  services,
  onSelectRecipe,
}: PageContentProps) {
  switch (page) {
    case "dashboard":
      return <Dashboard services={services} />;

    case "recipes":
      return (
        <Recipes
          service={services.recipes}
          onSelect={onSelectRecipe}
        />
      );

    case "planner":
      return (
        <Planner
          plannerService={services.planner}
          recipeService={services.recipes}
        />
      );

    case "shopping":
      return (
        <Shopping
          plannerService={services.planner}
          shoppingService={services.shopping}
        />
      );

    case "inventory":
      return <Inventory service={services.inventory} />;

    default:
      return null;
  }
}
