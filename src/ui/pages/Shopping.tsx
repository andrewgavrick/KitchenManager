
import { useEffect, useState } from "preact/hooks";
import type { ShoppingIngredient } from "../../domain/ingredient";
import type { PlannerService } from "../../application/planner-service";
import type {
  ShoppingService,
  ShoppingListItem,
} from "../../application/shopping-service";

const PLAN_PATH = "План питания.md";
const SHOPPING_PATH = "Покупки.md";

interface ShoppingProps {
  plannerService: PlannerService;
  shoppingService: ShoppingService;
}

interface ShoppingGroup {
  category: string;
  items: ShoppingListItem[];
}

export function Shopping({
  plannerService,
  shoppingService,
}: ShoppingProps) {
  const [items, setItems] = useState<ShoppingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadItems() {
    const ingredients = await plannerService.getShoppingList(
      PLAN_PATH,
      SHOPPING_PATH,
    );

    const loadedItems = await shoppingService.getItems(ingredients);
    setItems(loadedItems);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        await loadItems();
      } catch (reason) {
        if (!cancelled) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Не удалось загрузить список покупок",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [plannerService, shoppingService]);

  async function handleToggle(ingredient: ShoppingIngredient) {
    setError(null);

    try {
      await shoppingService.toggleItem(ingredient);
      await loadItems();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось обновить список покупок",
      );
    }
  }

  async function handleClearChecks() {
    setError(null);

    try {
      await shoppingService.clearChecks();
      await loadItems();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось сбросить отметки",
      );
    }
  }

  if (loading) {
    return <p className="kitchen__muted">Загрузка списка покупок...</p>;
  }

  if (error && items.length === 0) {
    return <p className="kitchen__error">{error}</p>;
  }

  const remainingItems = items.filter(
    (item) => item.ingredient.amount > 0,
  );

  const checkedCount = remainingItems.filter(
    (item) => item.checked,
  ).length;

  const groups: ShoppingGroup[] = Object.values(
    remainingItems.reduce<Record<string, ShoppingGroup>>(
      (result, item) => {
        const category =
          item.ingredient.category.trim() || "Без категории";

        if (!result[category]) {
          result[category] = {
            category,
            items: [],
          };
        }

        result[category].items.push(item);

        return result;
      },
      {},
    ),
  )
    .sort((a, b) => a.category.localeCompare(b.category, "ru"))
    .map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) =>
        a.ingredient.product.localeCompare(b.ingredient.product, "ru"),
      ),
    }));

  return (
    <div className="shopping">
      {error && <p className="kitchen__error">{error}</p>}

      <div className="shopping__summary">
        <span className="kitchen__muted">
          {checkedCount} из {remainingItems.length} куплено
        </span>

        <button
          type="button"
          className="mod-muted"
          onClick={() => void handleClearChecks()}
          disabled={checkedCount === 0}
        >
          Сбросить отметки
        </button>
      </div>

      {groups.length === 0 ? (
        <p className="kitchen__muted">
          Список покупок пуст. Возможно, всё уже есть в запасах.
        </p>
      ) : (
        <div className="shopping__groups">
          {groups.map((group) => (
            <section
              className="shopping__group"
              key={group.category}
            >
              <h3 className="shopping__category">
                {group.category}
                <span className="shopping__category-count">
                  {group.items.length}
                </span>
              </h3>

              <div className="shopping__list">
                {group.items.map(({ ingredient, checked }) => (
                  <label
                    className={`shopping__item ${
                      checked ? "shopping__item--checked" : ""
                    }`}
                    key={`${ingredient.product}:${ingredient.unit}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => void handleToggle(ingredient)}
                    />

                    <span className="shopping__item-name">
                      {ingredient.product}
                    </span>

                    <span className="shopping__item-amount">
                      {ingredient.amount} {ingredient.unit}
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
