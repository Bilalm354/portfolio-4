import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const COLORS = {
  wall: "#f4f5f8",
  ceiling: "#fbfcfd",
  floor: "#d8c6a8",
  plinth: "#ffffff",
  ink: "#0d1b3e",
  muted: "#4b5a78",
  accent: "#1a3470",
  accentSoft: "#e9eef8",
  paper: "#ffffff",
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
  if (background !== "transparent") {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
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

function canvas2d(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d")! };
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Shrinks a font until the text fits the width. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, size: number, kind: "sans" | "serif", width: number) {
  let px = size;
  do {
    ctx.font = `400 ${px}px ${fontFamily(kind)}`;
    px -= 4;
  } while (ctx.measureText(text).width > width && px > 20);
}

/**
 * Big figures painted on the wall behind a work plinth, with the tools used as small navy marks.
 * Transparent, so the wall shows through.
 */
export function numberWallTexture(figures: { value: string; label: string }[], stack: string[]): CanvasTexture {
  const width = 2048;
  const height = 1024;
  const { canvas, ctx } = canvas2d(width, height);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  const columns = Math.max(1, figures.length);
  const columnWidth = width / columns;
  figures.forEach((figure, i) => {
    const x = columnWidth * (i + 0.5);
    ctx.fillStyle = COLORS.accent;
    fitFont(ctx, figure.value, 250, "serif", columnWidth - 140);
    ctx.fillText(figure.value, x, 420);
    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 58px ${fontFamily("sans")}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    ctx.fillText(figure.label, x, 520);
  });
  if (figures.length > 1) {
    ctx.fillStyle = "rgba(26, 52, 112, 0.25)";
    for (let i = 1; i < columns; i++) ctx.fillRect(columnWidth * i - 2, 230, 4, 300);
  }
  // Tools as simple navy chips, centred in a row (wrapping onto a second row if needed).
  ctx.font = `500 46px ${fontFamily("sans")}`;
  const chips = stack.map((name) => ({ name, w: ctx.measureText(name).width + 64 }));
  const gap = 24;
  const rows: { name: string; w: number }[][] = [[]];
  let rowWidth = 0;
  for (const chip of chips) {
    if (rowWidth + chip.w > width - 200 && rows.at(-1)!.length) {
      rows.push([]);
      rowWidth = 0;
    }
    rows.at(-1)!.push(chip);
    rowWidth += chip.w + gap;
  }
  rows.forEach((row, r) => {
    const total = row.reduce((sum, c) => sum + c.w, 0) + gap * (row.length - 1);
    let x = (width - total) / 2;
    const y = 680 + r * 110;
    for (const chip of row) {
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.roundRect(x, y, chip.w, 84, 42);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(chip.name, x + chip.w / 2, y + 44);
      x += chip.w + gap;
    }
  });
  return toTexture(canvas);
}

/** A room name painted above a doorway or on a far wall. Transparent background. */
export function signTexture(text: string, caption?: string): CanvasTexture {
  const { canvas, ctx } = canvas2d(1024, 320);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = COLORS.ink;
  fitFont(ctx, text, 150, "serif", 940);
  ctx.fillText(text, 512, caption ? 120 : 160);
  if (caption) {
    ctx.fillStyle = COLORS.accent;
    ctx.font = `400 44px ${fontFamily("sans")}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "5px";
    ctx.fillText(caption.toUpperCase(), 512, 250);
  }
  return toTexture(canvas);
}

/** A soft sky for skylights, or a sky over low green hills for windows. Drawn in code. */
export function skyTexture(kind: "skylight" | "window"): CanvasTexture {
  const { canvas, ctx } = canvas2d(256, 384);
  const sky = ctx.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, "#a9cbee");
  sky.addColorStop(1, "#eaf3fc");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 384);
  // A few soft clouds.
  for (const [x, y, r] of [
    [60, 70, 46],
    [100, 60, 34],
    [190, 150, 40],
    [160, 160, 30],
  ]) {
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, "rgba(255,255,255,0.9)");
    cloud.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (kind === "window") {
    const hill = (base: number, height: number, wave: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 384);
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, base - Math.sin(x / wave) * height);
      ctx.lineTo(256, 384);
      ctx.fill();
    };
    hill(300, 14, 40, "#cddcc6");
    hill(330, 10, 27, "#b4c9ab");
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
