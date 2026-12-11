import { useEffect, useState } from "preact/hooks";
import type { RecipeService } from "../../application/recipe-service";
import type { RecipeRecord } from "../../infrastructure/recipe-repository";

interface RecipesProps {
  service: RecipeService;
  onSelect: (path: string) => void;
}

export function Recipes({ service, onSelect }: RecipesProps) {
  const [recipes, setRecipes] = useState<RecipeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    service.getAll()
      .then((result) => {
        if (!cancelled) setRecipes(result);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [service]);

  if (loading) {
    return <p className="kitchen__muted">Загружаем рецепты…</p>;
  }

  if (error) {
    return <p className="kitchen__error">Не удалось загрузить рецепты: {error}</p>;
  }

  if (recipes.length === 0) {
    return <p className="kitchen__muted">Рецептов пока нет.</p>;
  }

  return (
    <div className="recipes">
      <div className="recipes__summary">
        <span>{recipes.length} рецептов</span>
      </div>

      <div className="recipes__grid">
        {recipes.map(({ path, recipe }) => {
          const title = path.split("/").pop()?.replace(/\.md$/i, "") ?? path;

          return (
            <article
              className="recipe-card"
              key={path}
              onClick={() => onSelect(path)}
            >
              <div className="recipe-card__body">
                <h3 className="recipe-card__title">{title}</h3>

                <div className="recipe-card__meta">
                  {recipe.time_minutes != null && (
                    <span>
                      <span className="recipe-card__meta-icon">◷</span>
                      {recipe.time_minutes} мин
                    </span>
                  )}

                  <span>
                    <span className="recipe-card__meta-icon">♧</span>
                    {recipe.ingredients.length} ингредиентов
                  </span>

                  <span>
                    <span className="recipe-card__meta-icon">◉</span>
                    {recipe.servings} порц.
                  </span>
                </div>

                {recipe.equipment && (
                  <p className="recipe-card__equipment">
                    {recipe.equipment}
                  </p>
                )}
              </div>

              <div className="recipe-card__footer">
                <span className="recipe-card__path">{path}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
