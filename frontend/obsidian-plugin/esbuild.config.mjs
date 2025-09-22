import esbuild from "esbuild";
import fs from "fs";
import path from "path";
import { builtinModules } from "module";

const banner = {
  js: "/* eslint-disable */\n",
};

const isWatch = process.argv.includes("--watch");
const isProd = process.argv.includes("--prod");

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/state", "@codemirror/view", ...builtinModules],
  format: "cjs",
  target: "es2020",
  platform: "node",
  outfile: "main.js",
  sourcemap: !isProd,
  banner,
});

if (isWatch) {
  console.log("Watching plugin source files...");
  await context.watch();
  await context.serve({
    servedir: path.join(process.cwd(), "dist"),
  });
} else {
  await context.rebuild();
  await context.dispose();
  console.log("Build complete.");
}

if (!fs.existsSync("data")) {
  fs.mkdirSync("data");
}
