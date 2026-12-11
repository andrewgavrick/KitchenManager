
import { useEffect, useState } from "preact/hooks";
import type { KitchenServices } from "../KitchenView";

interface DashboardProps {
  services: KitchenServices;
}

interface DashboardData {
  recipesCount: number;
  stockCount: number;
}

export function Dashboard({ services }: DashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const [recipes, stock] = await Promise.all([
          services.recipes.getAll(),
          services.inventory.getAll(),
        ]);

        if (cancelled) return;

        setData({
          recipesCount: recipes.length,
          stockCount: stock.length,
        });
      } catch (error) {
        if (cancelled) return;

        setError(
          error instanceof Error
            ? error.message
            : "Не удалось загрузить обзор",
        );
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [services]);

  if (error) {
    return <p>Ошибка загрузки обзора: {error}</p>;
  }

  if (!data) {
    return <p>Загрузка обзора...</p>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard__stats">
        <div className="dashboard__stat">
          <span className="dashboard__stat-label">Рецепты</span>
          <strong className="dashboard__stat-value">
            {data.recipesCount}
          </strong>
        </div>

        <div className="dashboard__stat">
          <span className="dashboard__stat-label">Запасы</span>
          <strong className="dashboard__stat-value">
            {data.stockCount}
          </strong>
        </div>
      </div>
    </div>
  );
}
