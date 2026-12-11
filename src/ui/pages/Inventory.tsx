
import { useEffect, useState } from "preact/hooks";
import type { StockItem } from "../../domain/inventory";
import type { InventoryService } from "../../application/inventory-service";

interface InventoryProps {
  service: InventoryService;
}

const UNITS = ["г", "кг", "мл", "л", "шт."];

export function Inventory({ service }: InventoryProps) {
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState("");
  const [amount, setAmount] = useState("1");
  const [unit, setUnit] = useState("шт.");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const loaded = await service.getAll();

        if (!cancelled) setItems(loaded);
      } catch (reason) {
        if (!cancelled) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Не удалось загрузить запасы",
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
  }, [service]);

  function resetForm() {
    setProduct("");
    setAmount("1");
    setUnit("шт.");
    setEditingIndex(null);
  }

  function handleEdit(index: number) {
    const item = items[index];

    if (!item) return;

    setProduct(item.product);
    setAmount(String(item.amount));
    setUnit(item.unit);
    setEditingIndex(index);
    setError(null);
  }

  async function handleSubmit(event: Event) {
    event.preventDefault();

    const parsedAmount = Number(amount);

    if (!product.trim() || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError("Проверь название продукта и количество.");
      return;
    }

    setSaving(true);
    setError(null);

    const item: StockItem = {
      product: product.trim(),
      amount: parsedAmount,
      unit,
    };

    try {
      const updated =
        editingIndex === null
          ? await service.add(item)
          : await service.update(editingIndex, item);

      setItems(updated);
      resetForm();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось сохранить запас",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(index: number) {
    if (!window.confirm("Удалить продукт из запасов?")) return;

    setError(null);

    try {
      setItems(await service.remove(index));

      if (editingIndex === index) {
        resetForm();
      } else if (editingIndex !== null && editingIndex > index) {
        setEditingIndex(editingIndex - 1);
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось удалить продукт",
      );
    }
  }

  if (loading) {
    return <p className="kitchen__muted">Загрузка запасов...</p>;
  }

  return (
    <div className="inventory">
      {error && <p className="kitchen__error">{error}</p>}

      <form className="inventory__form" onSubmit={handleSubmit}>
        <h3 className="inventory__form-title">
          {editingIndex === null ? "Добавить продукт" : "Редактировать продукт"}
        </h3>

        <label className="inventory__field">
          <span>Продукт</span>
          <input
            type="text"
            value={product}
            onInput={(event) =>
              setProduct((event.currentTarget as HTMLInputElement).value)
            }
            placeholder="Например, куриная грудка"
            required
          />
        </label>

        <label className="inventory__field">
          <span>Количество</span>
          <input
            type="number"
            min="0"
            step="any"
            value={amount}
            onInput={(event) =>
              setAmount((event.currentTarget as HTMLInputElement).value)
            }
            required
          />
        </label>

        <label className="inventory__field">
          <span>Единица измерения</span>
          <select
            value={unit}
            onChange={(event) =>
              setUnit((event.currentTarget as HTMLSelectElement).value)
            }
          >
            {UNITS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <div className="inventory__form-actions">
          <button
            type="submit"
            className="mod-cta"
            disabled={saving}
          >
            {saving
              ? "Сохраняем..."
              : editingIndex === null
                ? "Добавить"
                : "Сохранить"}
          </button>

          {editingIndex !== null && (
            <button
              type="button"
              className="mod-muted"
              onClick={resetForm}
              disabled={saving}
            >
              Отмена
            </button>
          )}
        </div>
      </form>

      {items.length === 0 ? (
        <p className="kitchen__muted">Запасы пока пусты.</p>
      ) : (
        <div className="inventory__list">
          {items.map((item, index) => (
            <article className="inventory__item" key={`${item.product}:${index}`}>
              <div className="inventory__item-info">
                <strong>{item.product}</strong>
                <span>
                  {item.amount} {item.unit}
                </span>
              </div>

              <div className="inventory__item-actions">
                <button
                  type="button"
                  className="mod-muted"
                  onClick={() => handleEdit(index)}
                >
                  Изменить
                </button>

                <button
                  type="button"
                  className="mod-warning"
                  onClick={() => void handleRemove(index)}
                >
                  Удалить
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
