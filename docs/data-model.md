# Data Model

## 1. Overview

Kitchen Manager uses Markdown files with YAML frontmatter as its persistent storage.

The initial implementation supports the existing schema version 2.

```yaml
schema_version: 2
```

The Markdown body is user content and must be preserved when updating frontmatter.

## 2. Recipe

A recipe note has:

```yaml
type: recipe
schema_version: 2
```

### 2.1. Recipe properties

| Property | Description |
|---|---|
| `type` | Must be `recipe` |
| `schema_version` | Data schema version |
| `base_servings` | Number of servings represented by base ingredient quantities |
| `servings` | Currently selected number of servings |
| `scale_by` | Scaling mode: `servings` or `main` |
| `main_ingredient` | ID of the main ingredient |
| `main_amount` | Target amount of the main ingredient when using main scaling |
| `time_minutes` | Estimated preparation time |
| `equipment` | Required equipment |
| `ingredients` | Base ingredient quantities |
| `nutrition_per100` | Optional reference nutritional information |

### 2.2. Ingredients

Each ingredient contains:

| Property | Description |
|---|---|
| `id` | Stable identifier within the recipe |
| `name` | Original ingredient name |
| `amount` | Base quantity |
| `unit` | Measurement unit |
| `product` | Normalized shopping product name |
| `category` | Shopping category |
| `shopping` | Whether the ingredient participates in shopping calculations |

Additional properties may be present and must not be discarded.

### 2.3. Scaling

Base ingredient quantities are immutable during calculations.

For serving-based scaling:

`factor = requested_servings / base_servings`

For main-ingredient scaling:

`factor = target_main_amount / base_main_amount`

The base main ingredient is identified by `main_ingredient`.

The selected recipe scale is a presentation and editing state. It must not affect meal-plan calculations.

Preparation time and equipment are not scaled.

## 3. Meal Plan

A meal plan note has:

```yaml
type: meal-plan
schema_version: 2
```

Its `meals` property is an array.

Each meal contains:

| Property | Description |
|---|---|
| `id` | Unique meal entry identifier |
| `date` | Planned cooking date |
| `slot` | Meal slot, for example `Обед` or `Ужин` |
| `recipe` | Vault-relative path to the recipe note |
| `servings` | Number of servings to prepare |
| `active` | Whether this entry participates in calculations |
| `note` | Optional user note |

One meal entry represents one cooking operation.

A meal-plan entry always uses the recipe's base ingredient quantities:

`factor = meal.servings / recipe.base_servings`

The recipe's currently selected `servings` and `main_amount` do not affect this calculation.

Inactive entries do not participate in shopping calculations.

## 4. Shopping

Shopping requirements are calculated from active meal-plan entries.

### 4.1. Aggregation

Ingredients are grouped by their normalized `product`.

Ingredients with `shopping: false` are excluded.

Different products must remain separate even if their names or categories are similar.

Examples:

- Onion and onion for a different preparation may be normalized to one product.
- Different types of meat must not be merged automatically.
- Dairy products with different fat content must remain separate.

### 4.2. Required quantity

For each product:

`required = sum(scaled ingredient quantities)`

`to_buy = max(0, required - stock)`

Stock is entered manually and is not automatically decremented after cooking.

### 4.3. Purchase check state

A checked shopping item is associated with:

- Product
- Unit
- Final required quantity

If any of these values changes, the previous checked state no longer applies.

## 5. Inventory

Inventory is stored in the `stock` property of the meal-shopping note.

Each stock entry contains:

| Property | Description |
|---|---|
| `product` | Normalized product name |
| `amount` | Available quantity |
| `unit` | Measurement unit |

Example:

```yaml
stock:
  - product: Картофель
    amount: 20000
    unit: г
```

Stock is entered manually and is not automatically consumed after cooking.

## 6. Shopping state

Shopping state is stored in the `checked` property of the meal-shopping note.

Each entry is a serialized key containing:

- Product and unit identity.
- Final required quantity.

Example:

```yaml
checked:
  - '["[\"лук репчатый\",\"г\"]",900]'
```

A checked state is valid only for the exact product, unit and required quantity it represents.

If the required quantity changes, the previous checked state no longer applies.

The existing serialized format must remain supported for schema version 2 compatibility.

## 7. Nutrition

Existing recipes may contain `nutrition_per100`.

These values are reference estimates, not guaranteed precise nutritional data.

The plugin must preserve existing values and must not silently replace them with recalculated values.

## 8. Data preservation rules

- Preserve Markdown note bodies.
- Preserve unknown frontmatter properties.
- Do not overwrite base ingredient quantities during scaling.
- Do not automatically decrement stock after cooking.
- Do not merge distinct products based on fuzzy name matching.
- Do not perform destructive schema migrations.
- Keep the original manual shopping list and historical meal-plan content intact.

## 9. Open questions

The following details must be verified against the existing implementation:

- Exact unit conversion and compatibility rules.
- Full `nutrition_per100` structure.
- Whether stock entries with equivalent units are normalized before comparison.
- Exact serialization and parsing rules for `checked` keys.
