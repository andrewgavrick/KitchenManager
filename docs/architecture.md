# Architecture

## 1. Purpose

Kitchen Manager is an Obsidian plugin for managing:

- Recipes
- Meal planning
- Shopping lists
- Kitchen inventory
- Nutritional information
- Kitchen dashboard

The plugin replaces the existing DataviewJS-based kitchen setup.

Obsidian Markdown files remain the primary data storage.
The plugin provides the application logic and user interface.

## 2. Technology

- TypeScript
- Obsidian API
- Preact
- esbuild
- Vitest
- ESLint

## 3. Architectural principles

### 3.1. Vault as the source of truth

All persistent kitchen data is stored in Markdown files inside the Obsidian Vault.

The plugin must not introduce a separate database as the primary storage.

### 3.2. Preserve existing data

The plugin must work with the existing schema version 2.

When modifying frontmatter:

- Preserve the Markdown body.
- Preserve unknown frontmatter properties.
- Avoid destructive migrations.
- Use Obsidian APIs for frontmatter modifications.

### 3.3. Separation of concerns

The application is divided into four layers:

- UI — rendering and user interaction.
- Application — application workflows and orchestration.
- Domain — business rules and calculations.
- Infrastructure — reading and writing Vault data.

Dependencies should point inward:

UI → Application → Domain

Infrastructure implements the persistence operations required by the application.

The domain layer must not depend on Obsidian APIs or UI frameworks.

## 4. Project structure

```text
src/
  main.ts
  settings.ts
  styles.css

  domain/
    calculations.ts
    ingredient.ts
    inventory.ts
    meal.ts
    recipe.ts
    shopping.ts
    units.ts

  application/
    inventory-service.ts
    planner-service.ts
    recipe-service.ts
    shopping-service.ts

  infrastructure/
    vault-repository.ts
    recipe-repository.ts
    plan-repository.ts
    shopping-repository.ts

  ui/
    KitchenView.tsx
    components/
    pages/
      Dashboard.tsx
      Inventory.tsx
      Planner.tsx
      RecipeDetails.tsx
      Recipes.tsx
      Shopping.tsx

tests/
  fixtures/
```
## 5. Layer responsibilities
Domain
Contains:
- Domain types and entities.
- Ingredient and unit definitions.
- Recipe and meal representations.
- Inventory and shopping models.
- Pure calculations and business rules.
Must not import:
- obsidian
- preact
- Browser UI components
Application
Coordinates user-facing operations.

Examples:
- Creating and updating recipes.
- Building a meal plan.
- Calculating shopping requirements.
- Updating inventory.
Application services use domain logic and repository interfaces.
Infrastructure
Responsible for persistence.

Examples:
- Finding Markdown files.
- Parsing frontmatter.
- Reading recipe and plan data.
- Updating frontmatter without replacing note bodies.
Obsidian-specific APIs belong here or in the plugin integration layer.
UI
Responsible for:
- Rendering the Kitchen Manager view.
- Navigation between pages.
- Forms and user interactions.
- Displaying application state.
UI components should not contain business calculations or directly manipulate frontmatter.
## 6. Testing strategy
Domain tests
Test pure business logic without requiring an Obsidian instance.

Examples:
- Unit conversions.
- Recipe scaling.
- Ingredient aggregation.
- Shopping calculations.
- Inventory calculations.
Application tests
Test workflows using mocked repository interfaces.
Infrastructure tests
Test Markdown parsing and persistence behavior using fixtures.
UI tests
Add when the UI implementation becomes sufficiently complex.
## 7. Data compatibility
The initial implementation targets the existing schema version 2.

Schema changes must be explicit and documented.

Migrations must preserve existing user data and Markdown content.
## 8. Build and development
- npm run dev — watch mode.
- npm run build — production build.
- npm run typecheck — TypeScript checks.
- npm run lint — ESLint.
- npm test — Vitest.
- npm run check — complete validation.
Build artifacts are generated in dist/ and copied to the configured Obsidian Vault.
