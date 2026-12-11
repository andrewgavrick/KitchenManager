
import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  const envPath = path.resolve(".env.local");

  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) continue;

    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnv();

const production = process.argv.includes("--production");
const vaultPath = process.env.OBSIDIAN_VAULT_PATH;

const outputDir = path.resolve("dist");
const pluginDir = vaultPath
  ? path.join(vaultPath, ".obsidian", "plugins", "kitchen-manager")
  : null;

const copyPlugin = {
  name: "copy-plugin-to-vault",

  setup(build) {
    build.onEnd(async (result) => {
      if (result.errors.length > 0) return;

      if (!pluginDir) {
        console.log("No OBSIDIAN_VAULT_PATH configured. Output is in dist/");
        return;
      }

      fs.mkdirSync(pluginDir, { recursive: true });

      for (const file of ["main.js", "styles.css"]) {
        const source = path.join(outputDir, file);
        const destination = path.join(pluginDir, file);

        if (fs.existsSync(source)) {
          fs.copyFileSync(source, destination);
        }
      }
      fs.copyFileSync(
        path.resolve("manifest.json"),
        path.join(outputDir, "manifest.json")
      );

      fs.copyFileSync(
        path.resolve("manifest.json"),
        path.join(pluginDir, "manifest.json")
      );

      console.log(`Plugin copied to: ${pluginDir}`);
    });
  },
};

const options = {
  entryPoints: {
    main: "src/main.ts",
    styles: "src/styles.css",
  },
  outdir: outputDir,
  bundle: true,
  platform: "browser",
  format: "cjs",
  target: "es2018",
  external: ["obsidian"],
  sourcemap: !production,
  minify: production,
  logLevel: "info",
  plugins: [copyPlugin],
};

if (process.argv.includes("--watch")) {
  const context = await esbuild.context(options);
  await context.watch();
  console.log("Watching for changes...");
} else {
  await esbuild.build(options);
}
