
import { useEffect, useState } from "preact/hooks";
import {
  scaleRecipe,
  type RecipeScaleMode,
} from "../../domain/recipe";
import type { RecipeService } from "../../application/recipe-service";
import type { RecipeRecord } from "../../infrastructure/recipe-repository";

interface RecipeDetailsProps {
  service: RecipeService;
  path: string;
  onBack: () => void;
}

interface RecipeData {
  record: RecipeRecord;
  body: string;
}

function extractBody(content: string): string {
  return content
    .replace(/^---\s*\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "")
    .trim();
}

function extractInstructions(body: string): string {
  const lines = body.split(/\r?\n/);

  const start = lines.findIndex((line) =>
    /^##\s+Приготовление\s*$/i.test(line.trim()),
  );

  if (start === -1) return "";

  const end = lines.findIndex(
    (line, index) => index > start && /^#{1,6}\s/.test(line.trim()),
  );

  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join("\n")
    .trim();
}

function parseInstructions(markdown: string): string[] {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^\d+\.\s+/.test(line))
    .map((line) => line.replace(/^\d+\.\s+/, ""));
}

export function RecipeDetails({
  service,
  path,
  onBack,
}: RecipeDetailsProps) {
  const [data, setData] = useState<RecipeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [scaleMode, setScaleMode] = useState<RecipeScaleMode>("servings");
  const [selectedServings, setSelectedServings] = useState<number>(1);
  const [selectedMainAmount, setSelectedMainAmount] = useState<number>(1);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);
    setData(null);

    Promise.all([
      service.getByPath(path),
      service.getContent(path),
    ])
      .then(([record, content]) => {
        if (cancelled) return;

        if (!record) {
          setError("Рецепт не найден.");
          return;
        }

        setData({
          record,
          body: extractBody(content),
        });

        setScaleMode(record.recipe.scale_by);
        setSelectedServings(record.recipe.servings);
        setSelectedMainAmount(record.recipe.main_amount);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(
            reason instanceof Error ? reason.message : String(reason),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [service, path]);

  async function handleSaveScale() {
    if (saving) return;

    setSaving(true);
    setSaveMessage(null);
    setError(null);

    try {
      await service.updateScale(path, {
        scale_by: scaleMode,
        servings: selectedServings,
        main_amount: selectedMainAmount,
      });

      setData((current) => {
        if (!current) return current;

        return {
          ...current,
          record: {
            ...current.record,
            recipe: {
              ...current.record.recipe,
              scale_by: scaleMode,
              servings: selectedServings,
              main_amount: selectedMainAmount,
            },
          },
        };
      });

      setSaveMessage("Масштаб сохранён.");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : String(reason),
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="kitchen__muted">Загружаем рецепт…</p>;
  }

  if (error && !data) {
    return (
      <div>
        <button className="kitchen__back" onClick={onBack}>
          ← К рецептам
        </button>
        <p className="kitchen__error">{error}</p>
      </div>
    );
  }

  if (!data) {
    return <p className="kitchen__error">Не удалось загрузить рецепт.</p>;
  }

  const { recipe } = data.record;

  const mainIngredient = recipe.ingredients.find(
    (ingredient) => ingredient.id === recipe.main_ingredient,
  );

  const canScaleByMain =
    mainIngredient !== undefined &&
    typeof mainIngredient.amount === "number" &&
    mainIngredient.amount > 0 &&
    Number.isFinite(recipe.main_amount) &&
    recipe.main_amount >= 0;

  const servings = selectedServings;
  const mainAmount = selectedMainAmount;

  const recipeForScaling = {
    ...recipe,
    scale_by: scaleMode,
    servings,
    main_amount: mainAmount,
  };

  const scaled = scaleRecipe(recipeForScaling);
  const title = path.split("/").pop()?.replace(/\.md$/i, "") ?? path;

  const instructions = extractInstructions(data.body);
  const steps = parseInstructions(instructions);

  return (
    <div className="recipe-details">
      <button className="kitchen__back" onClick={onBack}>
        ← К рецептам
      </button>

      <header className="recipe-details__header">
        <h2 className="recipe-details__title">{title}</h2>

        <div className="recipe-details__meta">
          {recipe.time_minutes != null && (
            <span>{recipe.time_minutes} мин</span>
          )}
          <span>{recipe.servings} порц.</span>
          <span>{recipe.ingredients.length} ингредиентов</span>
        </div>

        {recipe.equipment && (
          <p className="recipe-details__equipment">
            {recipe.equipment}
          </p>
        )}
      </header>

      <section className="recipe-details__section">
        <h3>Способ пересчёта</h3>

        <div className="recipe-details__scale-modes">
          <button
            type="button"
            className={`recipe-details__scale-mode ${scaleMode === "servings" ? "is-active" : ""}`}
            aria-pressed={scaleMode === "servings"}
            onClick={() => {
              setScaleMode("servings");
              setSaveMessage(null);
            }}
          >
            По порциям
          </button>

          <button
            type="button"
            className={`recipe-details__scale-mode ${scaleMode === "main" ? "is-active" : ""}`}
            aria-pressed={scaleMode === "main"}
            disabled={!canScaleByMain}
            onClick={() => {
              setScaleMode("main");
              setSaveMessage(null);
            }}
          >
            По ингредиенту
          </button>
        </div>

        {scaleMode === "servings" && (
          <div className="recipe-details__servings">
            <span>Количество порций</span>

            <div className="recipe-details__servings-control">
              <button
                type="button"
                className="recipe-details__servings-button"
                disabled={servings <= 1}
                onClick={() => {
                  setSelectedServings((current) =>
                    Math.max(1, current - 1),
                  );
                  setSaveMessage(null);
                }}
              >
                −
              </button>

              <input
                className="recipe-details__scale-input"
                type="number"
                min="1"
                step="1"
                value={servings}
                onChange={(event) => {
                  const value = Number(event.currentTarget.value);
                  if (Number.isInteger(value) && value >= 1) {
                    setSelectedServings(value);
                    setSaveMessage(null);
                  }
                }}
              />

              <button
                type="button"
                className="recipe-details__servings-button"
                onClick={() => {
                  setSelectedServings((current) => current + 1);
                  setSaveMessage(null);
                }}
              >
                +
              </button>
            </div>
          </div>
        )}

        {scaleMode === "main" && mainIngredient && (
          <div className="recipe-details__servings">
            <span>
              {mainIngredient.name}
              {mainIngredient.unit ? ` (${mainIngredient.unit})` : ""}
            </span>

            <div className="recipe-details__servings-control">
              <button
                type="button"
                className="recipe-details__servings-button"
                disabled={mainAmount <= 1}
                onClick={() => {
                  setSelectedMainAmount((current) =>
                    Math.max(1, current - 1),
                  );
                  setSaveMessage(null);
                }}
              >
                −
              </button>

              <input
                className="recipe-details__scale-input"
                type="number"
                min="0.01"
                step="any"
                value={mainAmount}
                onChange={(event) => {
                  const value = Number(event.currentTarget.value);
                  if (Number.isFinite(value) && value > 0) {
                    setSelectedMainAmount(value);
                    setSaveMessage(null);
                  }
                }}
              />

              {mainIngredient.unit && <span>{mainIngredient.unit}</span>}

              <button
                type="button"
                className="recipe-details__servings-button"
                onClick={() => {
                  setSelectedMainAmount((current) => current + 1);
                  setSaveMessage(null);
                }}
              >
                +
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          className="kitchen__button"
          disabled={saving}
          onClick={handleSaveScale}
        >
          {saving ? "Сохраняем…" : "Сохранить масштаб"}
        </button>

        {saveMessage && (
          <p className="kitchen__muted">{saveMessage}</p>
        )}

        {error && (
          <p className="kitchen__error">{error}</p>
        )}
      </section>

      <section className="recipe-details__section">
        <h3>Ингредиенты</h3>

        <div className="recipe-details__ingredients">
          {scaled.ingredients.map((ingredient) => (
            <div
              className="recipe-details__ingredient"
              key={ingredient.id}
            >
              <span>{ingredient.name}</span>
              <strong>
                {ingredient.text ??
                  (typeof ingredient.scaledAmount === "number"
                    ? `${Number(ingredient.scaledAmount.toFixed(2))}${ingredient.unit ? ` ${ingredient.unit}` : ""}`
                    : "—")}
              </strong>
            </div>
          ))}
        </div>
      </section>

      <section className="recipe-details__section">
        <h3>Приготовление</h3>

        {steps.length > 0 ? (
          <ol className="recipe-details__steps">
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        ) : (
          <p className="kitchen__muted">
            В заметке не найдены шаги приготовления.
          </p>
        )}
      </section>
    </div>
  );
}
