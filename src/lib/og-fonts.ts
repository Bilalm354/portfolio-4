import { readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();

export const ogFonts = {
  newsreader: readFileSync(path.join(root, "node_modules/@fontsource/newsreader/files/newsreader-latin-500-normal.woff")),
  inter: readFileSync(path.join(root, "node_modules/@fontsource/inter/files/inter-latin-400-normal.woff")),
};
