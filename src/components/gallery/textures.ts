import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const COLORS = {
  wall: "#f1f1ed",
  ceiling: "#fafaf8",
  floor: "#d8c6a8",
  plinth: "#fbfbf9",
  ink: "#18202b",
  muted: "#5c6675",
  accent: "#3b5b85",
  accentSoft: "#e4ebf4",
  paper: "#fdfdfb",
} as const;

export interface TextLine {
  text: string;
  /** Pixel size on the canvas. */
  size: number;
  font?: "sans" | "serif";
  weight?: number;
  color?: string;
  /** Uppercase with letter spacing, for small labels. */
  label?: boolean;
  maxLines?: number;
  gapAfter?: number;
}

/** The site's own fonts (next/font), so plaques match the regular site. */
function fontFamily(kind: "sans" | "serif") {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--font-${kind}`).trim();
  return `${value || ""}${value ? ", " : ""}${kind === "serif" ? "Georgia, serif" : "system-ui, sans-serif"}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > width && last.includes(" ")) last = last.slice(0, last.lastIndexOf(" "));
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

/** Draws text onto a canvas and returns it as a texture: no font files or text meshes needed. */
interface TextureOptions {
  width: number;
  height: number;
  background?: string;
  padding?: number;
  align?: "left" | "center";
}

export function textTexture(
  lines: TextLine[],
  { width, height, background = COLORS.paper, padding = 48, align = "left" }: TextureOptions,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "top";
  ctx.textAlign = align;
  const x = align === "center" ? width / 2 : padding;
  let y = padding;
  for (const line of lines) {
    ctx.font = `${line.weight ?? 400} ${line.size}px ${fontFamily(line.font ?? "sans")}`;
    ctx.fillStyle = line.color ?? COLORS.ink;
    if ("letterSpacing" in ctx) ctx.letterSpacing = line.label ? `${line.size * 0.12}px` : "0px";
    const text = line.label ? line.text.toUpperCase() : line.text;
    for (const row of wrap(ctx, text, width - padding * 2, line.maxLines ?? 3)) {
      ctx.fillText(row, x, y);
      y += line.size * 1.3;
    }
    y += line.gapAfter ?? line.size * 0.5;
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Pale wooden planks, drawn in code. */
export function floorTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const plank = 64;
  for (let row = 0; row < 512 / plank; row++) {
    const shade = 236 - ((row * 37) % 5) * 3;
    ctx.fillStyle = `rgb(${shade}, ${shade - 14}, ${shade - 34})`;
    ctx.fillRect(0, row * plank, 512, plank);
    ctx.fillStyle = "rgba(120, 95, 60, 0.18)";
    ctx.fillRect(0, row * plank, 512, 2);
    const offset = (row * 173) % 512;
    ctx.fillRect(offset, row * plank, 2, plank);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
