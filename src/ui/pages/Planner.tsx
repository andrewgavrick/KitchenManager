
import { useEffect, useState } from "preact/hooks";
import type { Meal } from "../../domain/meal";
import type { MealPlan } from "../../infrastructure/plan-repository";
import type { RecipeRecord } from "../../infrastructure/recipe-repository";
import type { RecipeService } from "../../application/recipe-service";
import type { PlannerService } from "../../application/planner-service";

const PLAN_PATH = "План питания.md";

interface PlannerProps {
  plannerService: PlannerService;
  recipeService: RecipeService;
}

interface MealWithTitle {
  meal: Meal;
  title: string;
}

interface DayGroup {
  date: string;
  meals: MealWithTitle[];
}

function formatDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);

  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(parsed);
}

function getRecipeTitle(path: string): string {
  return path.split("/").pop()?.replace(/\.md$/i, "") ?? path;
}

export function Planner({
  plannerService,
  recipeService,
}: PlannerProps) {
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [meals, setMeals] = useState<MealWithTitle[]>([]);
  const [recipes, setRecipes] = useState<RecipeRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [date, setDate] = useState(
    new Date().toLocaleDateString("en-CA"),
  );
  const [slot, setSlot] = useState("Завтрак");
  const [recipePath, setRecipePath] = useState("");
  const [servings, setServings] = useState("2");
  const [saving, setSaving] = useState(false);

  async function loadData() {
    const [loadedPlan, loadedRecipes] = await Promise.all([
      plannerService.getPlan(PLAN_PATH),
      recipeService.getAll(),
    ]);

    const mealsWithTitles = loadedPlan.meals.map((meal) => {
      const recipe = loadedRecipes.find(
        (item) => item.path === meal.recipe,
      );

      return {
        meal,
        title: recipe ? getRecipeTitle(recipe.path) : meal.recipe,
      };
    });

    setPlan(loadedPlan);
    setMeals(mealsWithTitles);
    setRecipes(loadedRecipes);

    const firstRecipe = loadedRecipes[0];

    if (!recipePath && firstRecipe) {
      setRecipePath(firstRecipe.path);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        await loadData();
      } catch (reason) {
        if (!cancelled) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Не удалось загрузить план питания",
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
  }, [plannerService, recipeService]);

  function resetForm() {
    setShowForm(false);
    setEditingMealId(null);
    setDate(new Date().toLocaleDateString("en-CA"));
    setSlot("Завтрак");
    setServings("2");
  }

  function handleEditMeal(meal: Meal) {
    setEditingMealId(meal.id);
    setDate(meal.date);
    setSlot(meal.slot);
    setRecipePath(meal.recipe);
    setServings(String(meal.servings));
    setError(null);
    setShowForm(true);
  }

  async function handleRemoveMeal(mealId: string) {
    if (!window.confirm("Удалить этот приём пищи из плана?")) {
      return;
    }

    setError(null);

    try {
      await plannerService.removeMeal(PLAN_PATH, mealId);
      await loadData();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось удалить приём пищи",
      );
    }
  }

  async function handleToggleActive(meal: Meal) {
    const updatedMeal = {
      ...meal,
      active: !meal.active,
    };

    setError(null);

    try {
      await plannerService.updateMeal(PLAN_PATH, updatedMeal);
      await loadData();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось изменить активность приёма пищи",
      );
    }
  }

  async function handleSubmit(event: Event) {
    event.preventDefault();

    const parsedServings = Number(servings);

    if (
      !date ||
      !recipePath ||
      !Number.isInteger(parsedServings) ||
      parsedServings < 1
    ) {
      setError("Проверь дату, рецепт и количество порций.");
      return;
    }

    setSaving(true);
    setError(null);

    const meal: Meal = {
      id: editingMealId ?? crypto.randomUUID(),
      date,
      slot,
      recipe: recipePath,
      servings: parsedServings,
      active: editingMealId
        ? meals.find((item) => item.meal.id === editingMealId)?.meal.active ?? true
        : true,
      note: editingMealId
        ? meals.find((item) => item.meal.id === editingMealId)?.meal.note ?? ""
        : "",
    };

    try {
      if (editingMealId) {
        await plannerService.updateMeal(PLAN_PATH, meal);
      } else {
        await plannerService.addMeal(PLAN_PATH, meal);
      }

      await loadData();
      resetForm();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось сохранить приём пищи",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="kitchen__muted">Загрузка плана...</p>;
  }

  if (!plan) {
    return <p className="kitchen__error">{error ?? "План не загружен."}</p>;
  }

  const slotOrder = ["Завтрак", "Обед", "Ужин", "Перекус"];

  const groups: DayGroup[] = Object.values(
    meals.reduce<Record<string, DayGroup>>((result, item) => {
      const mealDate = item.meal.date;

      if (!result[mealDate]) {
        result[mealDate] = { date: mealDate, meals: [] };
      }

      result[mealDate].meals.push(item);

      return result;
    }, {}),
  )
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((group) => ({
      ...group,
      meals: [...group.meals].sort(
        (a, b) =>
          slotOrder.indexOf(a.meal.slot) -
          slotOrder.indexOf(b.meal.slot),
      ),
    }));

  return (
    <div className="planner">
      {error && <p className="kitchen__error">{error}</p>}

      <div className="planner__toolbar">
        <span className="kitchen__muted">
          {meals.length} приёмов пищи
        </span>

        <button
          type="button"
          className="mod-cta"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingMealId(null);
              setShowForm(true);
            }
          }}
        >
          {showForm ? "Отмена" : "+ Добавить"}
        </button>
      </div>

      {showForm && (
        <form className="planner__form" onSubmit={handleSubmit}>
          <h3 className="planner__form-title">
            {editingMealId ? "Редактировать приём пищи" : "Новый приём пищи"}
          </h3>

          <label className="planner__field">
            <span>Дата</span>
            <input
              type="date"
              value={date}
              onInput={(event) =>
                setDate((event.currentTarget as HTMLInputElement).value)
              }
              required
            />
          </label>

          <label className="planner__field">
            <span>Приём пищи</span>
            <select
              value={slot}
              onChange={(event) =>
                setSlot((event.currentTarget as HTMLSelectElement).value)
              }
            >
              <option value="Завтрак">Завтрак</option>
              <option value="Обед">Обед</option>
              <option value="Ужин">Ужин</option>
              <option value="Перекус">Перекус</option>
            </select>
          </label>

          <label className="planner__field">
            <span>Рецепт</span>
            <select
              value={recipePath}
              onChange={(event) =>
                setRecipePath((event.currentTarget as HTMLSelectElement).value)
              }
              required
            >
              {recipes.map((recipe) => (
                <option key={recipe.path} value={recipe.path}>
                  {getRecipeTitle(recipe.path)}
                </option>
              ))}
            </select>
          </label>

          <label className="planner__field">
            <span>Количество порций</span>
            <input
              type="number"
              min="1"
              step="1"
              value={servings}
              onInput={(event) => {
                setServings((event.currentTarget as HTMLInputElement).value);
              }}
              required
            />
          </label>

          <div className="planner__form-actions">
            <button
              type="submit"
              className="mod-cta"
              disabled={saving || recipes.length === 0}
            >
              {saving
                ? "Сохраняем..."
                : editingMealId
                  ? "Сохранить изменения"
                  : "Добавить в план"}
            </button>

            <button
              type="button"
              className="mod-muted"
              onClick={resetForm}
              disabled={saving}
            >
              Отмена
            </button>
          </div>

          {recipes.length === 0 && (
            <p className="kitchen__muted">
              Сначала добавь хотя бы один рецепт.
            </p>
          )}
        </form>
      )}

      {groups.length === 0 ? (
        <p className="kitchen__muted">План пока пуст.</p>
      ) : (
        groups.map((group) => (
          <section className="planner__day" key={group.date}>
            <h3 className="planner__date">{formatDate(group.date)}</h3>

            <div className="planner__meals">
              {group.meals.map(({ meal, title }) => (
                <article
                  className={`planner__meal ${
                    meal.active ? "" : "planner__meal--inactive"
                  }`}
                  key={meal.id}
                >

                  <label className="planner__active-toggle">
                    <input
                      type="checkbox"
                      checked={meal.active}
                      onChange={() => void handleToggleActive(meal)}
                    />
                    <span>Учитывать в плане</span>
                  </label>

                  <div className="planner__meal-header">
                    <strong className="planner__meal-slot">
                      {meal.slot}
                    </strong>
                    <span className="planner__meal-servings">
                      {meal.servings} порц.
                    </span>
                  </div>

                  <div className="planner__meal-title">{title}</div>

                  {meal.note && (
                    <p className="planner__meal-note">{meal.note}</p>
                  )}

                  <button
                    type="button"
                    className="mod-muted"
                    onClick={() => handleEditMeal(meal)}
                  >
                    Изменить
                  </button>

                  <button
                    type="button"
                    className="mod-warning"
                    onClick={() => void handleRemoveMeal(meal.id)}
                  >
                    Удалить
                  </button>
                </article>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
