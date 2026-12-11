
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TFile, type App } from "obsidian";
import { RecipeRepository } from "../src/infrastructure/recipe-repository";

vi.mock("obsidian", () => ({
  TFile: class TFile {
    path: string;
    extension = "md";

    constructor(path: string) {
      this.path = path;
    }
  },
  parseYaml: vi.fn(),
}));

function createRepository() {
  const file = Object.assign(Object.create(TFile.prototype), {
    path: "Recipes/Test recipe.md",
    extension: "md",
  }) as TFile;

  const frontmatter: Record<string, unknown> = {
    type: "recipe",
    schema_version: 2,
    base_servings: 4,
    servings: 4,
    scale_by: "servings",
    main_ingredient: "main",
    main_amount: 700,
    custom_field: "preserve me",
    ingredients: [],
  };

  const processFrontMatter = vi.fn(
    async (
      _file: TFile,
      callback: (frontmatter: Record<string, unknown>) => void,
    ) => {
      callback(frontmatter);
    },
  );

  const app = {
    vault: {
      getAbstractFileByPath: vi.fn(() => file),
    },
    fileManager: {
      processFrontMatter,
    },
  } as unknown as App;

  return {
    repository: new RecipeRepository(app),
    frontmatter,
    processFrontMatter,
  };
}

describe("RecipeRepository.updateScale", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates scale settings in frontmatter", async () => {
    const { repository, frontmatter } = createRepository();

    await repository.updateScale("Recipes/Test recipe.md", {
      scale_by: "main",
      servings: 6,
      main_amount: 1200,
    });

    expect(frontmatter).toMatchObject({
      scale_by: "main",
      servings: 6,
      main_amount: 1200,
    });
  });

  it("preserves other frontmatter properties", async () => {
    const { repository, frontmatter } = createRepository();

    await repository.updateScale("Recipes/Test recipe.md", {
      scale_by: "servings",
      servings: 8,
      main_amount: 1400,
    });

    expect(frontmatter.custom_field).toBe("preserve me");
    expect(frontmatter.type).toBe("recipe");
    expect(frontmatter.schema_version).toBe(2);
    expect(frontmatter.base_servings).toBe(4);
    expect(frontmatter.main_ingredient).toBe("main");
    expect(frontmatter.ingredients).toEqual([]);
  });

  it("rejects zero servings", async () => {
    const { repository, processFrontMatter } = createRepository();

    await expect(
      repository.updateScale("Recipes/Test recipe.md", {
        scale_by: "servings",
        servings: 0,
        main_amount: 700,
      }),
    ).rejects.toThrow("Servings must be a positive integer");

    expect(processFrontMatter).not.toHaveBeenCalled();
  });

  it("rejects fractional servings", async () => {
    const { repository, processFrontMatter } = createRepository();

    await expect(
      repository.updateScale("Recipes/Test recipe.md", {
        scale_by: "servings",
        servings: 2.5,
        main_amount: 700,
      }),
    ).rejects.toThrow("Servings must be a positive integer");

    expect(processFrontMatter).not.toHaveBeenCalled();
  });

  it("rejects non-positive main ingredient amount", async () => {
    const { repository, processFrontMatter } = createRepository();

    await expect(
      repository.updateScale("Recipes/Test recipe.md", {
        scale_by: "main",
        servings: 4,
        main_amount: 0,
      }),
    ).rejects.toThrow("Main ingredient amount must be greater than zero");

    expect(processFrontMatter).not.toHaveBeenCalled();
  });

  it("rejects files that are not recipes", async () => {
    const { repository, frontmatter, processFrontMatter } =
      createRepository();

    frontmatter.type = "note";

    await expect(
      repository.updateScale("Recipes/Test recipe.md", {
        scale_by: "servings",
        servings: 4,
        main_amount: 700,
      }),
    ).rejects.toThrow("Not a recipe: Recipes/Test recipe.md");

    expect(processFrontMatter).toHaveBeenCalledOnce();
  });
});
