import {
  parseYaml,
  TFile,
  type App,
} from "obsidian";

export type Frontmatter = Record<string, unknown>;

export class VaultRepository {
  constructor(private readonly app: App) {}

  getMarkdownFile(path: string): TFile {
    const normalizedPath = path.trim().replace(/^\/+/, "");

    const file = this.app.vault.getAbstractFileByPath(normalizedPath);

    if (!(file instanceof TFile)) {
      throw new Error(`Markdown file not found: ${normalizedPath}`);
    }

    if (file.extension !== "md") {
      throw new Error(`File is not Markdown: ${normalizedPath}`);
    }

    return file;
  }

  async readContent(path: string): Promise<string> {
    const file = this.getMarkdownFile(path);
    return this.app.vault.read(file);
  }

  async readFrontmatter(path: string): Promise<Frontmatter> {
    const content = await this.readContent(path);

    const match = content.match(
      /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/,
    );

    if (!match) {
      return {};
    }

    const parsed: unknown = parseYaml(match[1] ?? "");

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      throw new Error(`Invalid frontmatter in: ${path}`);
    }

    return parsed as Frontmatter;
  }

  async updateFrontmatter(
    path: string,
    update: (frontmatter: Frontmatter) => void,
  ): Promise<void> {
    const file = this.getMarkdownFile(path);

    await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
      update(frontmatter as Frontmatter);
    });
  }
}
