// The World — Sunday 6 December 2026.
// A single-page newspaper front page rendered to a 1024x1024 PNG.
// Pure Node.js standard library: no dependencies, no network access.
// Every story below was reported on 6 December 2026 and names its source.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ---------------------------------------------------------------------------
// Page configuration: dimensions, palette, and the day's stories.
// ---------------------------------------------------------------------------

interface StoryCard {
  headline: string;
  body: string;
  source: string;
}

interface PageConfig {
  width: number;
  height: number;
  margin: number;
  paper: [number, number, number];
  ink: [number, number, number];
  accent: [number, number, number];
  masthead: string;
  dateline: string;
  lead: StoryCard;
  cards: StoryCard[];
}

const PAGE: PageConfig = {
  width: 1024,
  height: 1024,
  margin: 36,
  paper: [253, 252, 246],
  ink: [17, 17, 17],
  accent: [139, 26, 26],
  masthead: "THE WORLD",
  dateline: "SUNDAY 6 DECEMBER 2026",
  lead: {
    headline: "US MILITARY EXECUTES FORT HOOD GUNMAN BY FIRING SQUAD",
    body: "NIDAL HASAN, CONVICTED OF THE 2009 FORT HOOD SHOOTING, WAS EXECUTED BY FIRING SQUAD, THE FIRST US MILITARY EXECUTION IN 65 YEARS.",
    source: "NBC NEWS",
  },
  cards: [
    {
      headline: "CHINA TESTS SATELLITE MISSILE INTERCEPTION",
      body: "REUTERS REPORTS CHINA TESTED A SATELLITE-BASED INTERCEPTION IN LATE OCTOBER: A SATELLITE IN ORBIT LAUNCHED A PROJECTILE AT A GROUND-FIRED MISSILE.",
      source: "REUTERS",
    },
    {
      headline: "BITCOIN FALLS BELOW $42,000",
      body: "THE CRYPTOCURRENCY DROPS BELOW $42,000 FOR THE FIRST TIME IN THREE YEARS.",
      source: "MARKET DATA",
    },
    {
      headline: "NVIDIA DELAYS QUARTERLY FILING",
      body: "THE CHIPMAKER DELAYS ITS 10-Q OVER SIGNIFICANT INTERNAL-CONTROL WEAKNESSES AND REVIEWS TAIWAN SHIPMENTS.",
      source: "SEC FILING",
    },
    {
      headline: "TRUMP WARNS OF 300% TARIFFS",
      body: "FIRMS NOT BUILDING IN THE US COULD FACE 300% TARIFFS, THE PRESIDENT WARNS.",
      source: "REAGAN LIBRARY SPEECH",
    },
    {
      headline: "TUNNEL BLAZE KILLS 26 IN CHINA",
      body: "A TRUCK CATCHES FIRE IN AN EXPRESSWAY TUNNEL IN EASTERN CHINA, KILLING 26 PEOPLE.",
      source: "STATE MEDIA",
    },
    {
      headline: "UK SPY CHIEF: 600,000 RUSSIAN TROOPS KILLED",
      body: "OVER 600,000 RUSSIAN TROOPS HAVE BEEN KILLED IN UKRAINE, THE UK INTELLIGENCE CHIEF SAYS.",
      source: "UK INTELLIGENCE CHIEF",
    },
    {
      headline: "GUKESH DRAWS GAME 8",
      body: "WORLD CHESS CHAMPION GUKESH DRAWS GAME 8 AGAINST SINDAROV.",
      source: "WORLD CHESS CHAMPIONSHIP",
    },
  ],
};

// ---------------------------------------------------------------------------
// A compact 5x7 bitmap typeface. Each glyph is seven rows of five bits,
// stored as numbers; bit 4 is the leftmost column.
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
  "-": [0, 0, 0, 0x1f, 0, 0, 0],
  "—": [0, 0, 0x1f, 0x1f, 0, 0, 0],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "*": [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  "#": [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  "<": [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  ">": [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
};

const GLYPH_W = 5;
const GLYPH_H = 7;

// ---------------------------------------------------------------------------
// Canvas: an RGB pixel buffer with drawing primitives.
// ---------------------------------------------------------------------------

type Rgb = [number, number, number];

class Canvas {
  readonly width: number;
  readonly height: number;
  private pixels: Uint8Array;

  constructor(width: number, height: number, fill: Rgb) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height * 3);
    this.fillRect(0, 0, width, height, fill);
  }

  setPixel(x: number, y: number, color: Rgb): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const at = (y * this.width + x) * 3;
    this.pixels[at] = color[0];
    this.pixels[at + 1] = color[1];
    this.pixels[at + 2] = color[2];
  }

  fillRect(x: number, y: number, w: number, h: number, color: Rgb): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        this.setPixel(xx, yy, color);
      }
    }
  }

  hLine(x: number, y: number, w: number, color: Rgb, thick = 1): void {
    this.fillRect(x, y, w, thick, color);
  }

  vLine(x: number, y: number, h: number, color: Rgb, thick = 1): void {
    this.fillRect(x, y, thick, h, color);
  }

  frame(x: number, y: number, w: number, h: number, color: Rgb, thick = 1): void {
    this.hLine(x, y, w, color, thick);
    this.hLine(x, y + h - thick, w, color, thick);
    this.vLine(x, y, h, color, thick);
    this.vLine(x + w - thick, y, h, color, thick);
  }

  disc(cx: number, cy: number, r: number, color: Rgb): void {
    for (let yy = cy - r; yy <= cy + r; yy++) {
      for (let xx = cx - r; xx <= cx + r; xx++) {
        const dx = xx - cx;
        const dy = yy - cy;
        if (dx * dx + dy * dy <= r * r) this.setPixel(xx, yy, color);
      }
    }
  }

  // Draw one glyph of the bitmap typeface, scaled by `scale`.
  glyph(ch: string, x: number, y: number, scale: number, color: Rgb): void {
    const rows = GLYPHS[ch] ?? GLYPHS["?"];
    for (let row = 0; row < GLYPH_H; row++) {
      for (let col = 0; col < GLYPH_W; col++) {
        if ((rows[row] >> (GLYPH_W - 1 - col)) & 1) {
          this.fillRect(x + col * scale, y + row * scale, scale, scale, color);
        }
      }
    }
  }

  textWidth(text: string, scale: number): number {
    let w = 0;
    for (const ch of text.toUpperCase()) {
      w += (GLYPH_W + 1) * scale;
    }
    return w > 0 ? w - scale : 0;
  }

  text(text: string, x: number, y: number, scale: number, color: Rgb): number {
    let cx = x;
    for (const ch of text.toUpperCase()) {
      this.glyph(ch, cx, y, scale, color);
      cx += (GLYPH_W + 1) * scale;
    }
    return cx;
  }

  textCentred(text: string, cx: number, y: number, scale: number, color: Rgb): void {
    const w = this.textWidth(text, scale);
    this.text(text, Math.round(cx - w / 2), y, scale, color);
  }

  // Greedy word wrap: returns lines that fit inside maxWidth pixels.
  wrap(text: string, maxWidth: number, scale: number): string[] {
    const words = text.toUpperCase().split(/\s+/).filter((w) => w.length > 0);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const trial = current ? `${current} ${word}` : word;
      if (this.textWidth(trial, scale) <= maxWidth || current === "") {
        current = trial;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  // Write out the pixel buffer as raw scanlines (filter byte 0 per row).
  rawScanlines(): Buffer {
    const rowBytes = this.width * 3;
    const out = Buffer.alloc((rowBytes + 1) * this.height);
    for (let y = 0; y < this.height; y++) {
      const src = y * rowBytes;
      const dst = y * (rowBytes + 1);
      out[dst] = 0;
      out.set(this.pixels.subarray(src, src + rowBytes), dst + 1);
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Minimal PNG encoder (CRC32 + zlib deflate, no external code).
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(canvas: Canvas): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(canvas.width, 0);
  header.writeUInt32BE(canvas.height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: truecolour RGB
  header[10] = 0; // compression
  header[11] = 0; // filter
  header[12] = 0; // interlace
  const idat = zlib.deflateSync(canvas.rawScanlines(), { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// The lead-story illustration: a courthouse frontage under a pale sky,
// a flag on a pole, and a low sun — drawn with plain rectangles and discs.
// ---------------------------------------------------------------------------

function drawLeadScene(sheet: Canvas, x: number, y: number, w: number, h: number): void {
  const sky: Rgb = [188, 211, 232];
  const sun: Rgb = [232, 196, 110];
  const ground: Rgb = [96, 96, 88];
  const stone: Rgb = [226, 222, 210];
  const darkStone: Rgb = [176, 170, 156];
  const flagRed: Rgb = [178, 52, 52];
  const flagWhite: Rgb = [245, 245, 240];
  const flagBlue: Rgb = [52, 72, 120];
  const ink: Rgb = PAGE.ink;

  sheet.fillRect(x, y, w, h, sky);
  sheet.disc(x + Math.floor(w * 0.78), y + Math.floor(h * 0.2), 26, sun);
  // Drifting clouds.
  sheet.fillRect(x + 24, y + 26, 120, 16, flagWhite);
  sheet.fillRect(x + 52, y + 42, 90, 14, flagWhite);
  sheet.fillRect(x + w - 190, y + 78, 130, 14, flagWhite);
  // Ground.
  sheet.fillRect(x, y + Math.floor(h * 0.72), w, h - Math.floor(h * 0.72), ground);
  // Courthouse: plinth, columns, pediment.
  const houseW = Math.floor(w * 0.56);
  const houseX = x + Math.floor((w - houseW) / 2);
  const baseY = y + Math.floor(h * 0.72);
  sheet.fillRect(houseX, baseY - 96, houseW, 96, stone);
  sheet.fillRect(houseX - 10, baseY - 10, houseW + 20, 10, darkStone);
  for (let i = 0; i < 5; i++) {
    const colX = houseX + 14 + i * Math.floor((houseW - 28) / 4);
    sheet.fillRect(colX, baseY - 88, 10, 78, darkStone);
  }
  // Triangular pediment.
  for (let row = 0; row < 26; row++) {
    const half = Math.floor((houseW / 2) * (1 - row / 26));
    const cx = houseX + Math.floor(houseW / 2);
    sheet.hLine(cx - half, baseY - 96 - 26 + row, half * 2, darkStone);
  }
  // Flag pole and flag.
  const poleX = x + 22;
  sheet.vLine(poleX, y + 34, baseY - y - 34, ink, 3);
  const flagX = poleX + 3;
  const flagY = y + 38;
  for (let stripe = 0; stripe < 7; stripe++) {
    const col = stripe % 2 === 0 ? flagRed : flagWhite;
    sheet.fillRect(flagX, flagY + stripe * 6, 56, 6, col);
  }
  sheet.fillRect(flagX, flagY, 32, 24, flagBlue);
  sheet.frame(x, y, w, h, ink, 2);
}

// ---------------------------------------------------------------------------
// Page composition.
// ---------------------------------------------------------------------------

function drawSourceLine(sheet: Canvas, x: number, y: number, source: string): void {
  sheet.text(`SOURCE: ${source} - 6 DECEMBER 2026`, x, y, 1, PAGE.accent);
}

function drawCard(sheet: Canvas, x: number, y: number, w: number, h: number, card: StoryCard): void {
  sheet.vLine(x, y + 4, h - 8, PAGE.accent, 3);
  const textX = x + 14;
  const innerW = w - 14;
  const headlineLines = sheet.wrap(card.headline, innerW, 2);
  let cy = y + 2;
  for (const line of headlineLines.slice(0, 2)) {
    sheet.text(line, textX, cy, 2, PAGE.ink);
    cy += 18;
  }
  const bodyLines = sheet.wrap(card.body, innerW, 1);
  for (const line of bodyLines.slice(0, 3)) {
    sheet.text(line, textX, cy, 1, PAGE.ink);
    cy += 10;
  }
  drawSourceLine(sheet, textX, y + h - 14, card.source);
}

function buildPage(): Canvas {
  const sheet = new Canvas(PAGE.width, PAGE.height, PAGE.paper);
  const m = PAGE.margin;
  const contentW = PAGE.width - m * 2;
  const cx = PAGE.width / 2;

  // Outer border.
  sheet.frame(14, 14, PAGE.width - 28, PAGE.height - 28, PAGE.ink, 2);

  // Masthead.
  sheet.textCentred(PAGE.masthead, cx, 34, 7, PAGE.ink);
  sheet.hLine(m, 108, contentW, PAGE.ink, 3);
  sheet.hLine(m, 114, contentW, PAGE.ink, 1);
  sheet.textCentred(PAGE.dateline, cx, 126, 2, PAGE.accent);
  sheet.textCentred("THE WORLD IN ONE PAGE", cx, 150, 1, PAGE.ink);
  sheet.hLine(m, 172, contentW, PAGE.ink, 1);

  // Lead story: headline and body on the left, illustration on the right.
  const leadTop = 190;
  const sceneW = 380;
  const sceneX = PAGE.width - m - sceneW;
  const leadTextW = sceneX - m - 28;
  const leadLines = sheet.wrap(PAGE.lead.headline, leadTextW, 3);
  let ly = leadTop;
  for (const line of leadLines) {
    sheet.text(line, m, ly, 3, PAGE.ink);
    ly += 28;
  }
  ly += 8;
  sheet.hLine(m, ly, leadTextW, PAGE.accent, 2);
  ly += 14;
  const bodyLines = sheet.wrap(PAGE.lead.body, leadTextW, 2);
  for (const line of bodyLines) {
    sheet.text(line, m, ly, 2, PAGE.ink);
    ly += 20;
  }
  ly += 10;
  drawSourceLine(sheet, m, ly, PAGE.lead.source);
  drawLeadScene(sheet, sceneX, leadTop, sceneW, 210);

  // Section divider.
  const sectionY = 448;
  sheet.hLine(m, sectionY, contentW, PAGE.ink, 3);
  sheet.text("ALSO TODAY", m, sectionY + 12, 2, PAGE.accent);
  sheet.hLine(m, sectionY + 36, contentW, PAGE.ink, 1);

  // Seven smaller stories in a two-column grid, plus a closing note card.
  const gridTop = sectionY + 52;
  const colW = Math.floor((contentW - 24) / 2);
  const rowH = 118;
  const slots: (StoryCard | null)[] = [...PAGE.cards, null];
  slots.forEach((card, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = m + col * (colW + 24);
    const y = gridTop + row * rowH;
    if (card) {
      drawCard(sheet, x, y, colW, rowH - 12, card);
    } else {
      sheet.vLine(x, y + 4, rowH - 20, PAGE.accent, 3);
      sheet.text("ABOUT THIS PAGE", x + 14, y + 2, 2, PAGE.ink);
      const note = sheet.wrap(
        "EIGHT STORIES FROM SUNDAY 6 DECEMBER 2026, EACH WITH ITS SOURCE, SET ON ONE PAGE.",
        colW - 14,
        1,
      );
      let ny = y + 26;
      for (const line of note) {
        sheet.text(line, x + 14, ny, 1, PAGE.ink);
        ny += 10;
      }
      sheet.text("THE WORLD - 6 DECEMBER 2026", x + 14, y + rowH - 26, 1, PAGE.accent);
    }
  });

  // Footer.
  const footerY = PAGE.height - 44;
  sheet.hLine(m, footerY, contentW, PAGE.ink, 1);
  sheet.textCentred("THE WORLD - SUNDAY 6 DECEMBER 2026 - ALL STORIES SOURCED AND DATED", cx, footerY + 10, 1, PAGE.ink);
  return sheet;
}

// ---------------------------------------------------------------------------
// Output validation: the gate's caps, checked on the written file.
// ---------------------------------------------------------------------------

function validate(target: string): void {
  const data = fs.readFileSync(target);
  if (data.length > 1048576) {
    throw new Error(`output too large: ${data.length} bytes (cap 1,048,576)`);
  }
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!data.subarray(0, 8).equals(pngSig)) {
    throw new Error("output is not a PNG file");
  }
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (width !== PAGE.width || height !== PAGE.height) {
    throw new Error(`wrong dimensions: ${width}x${height}, expected ${PAGE.width}x${PAGE.height}`);
  }
  console.log(`OK: ${target} — ${width}x${height}, ${data.length} bytes`);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const target = path.join(outDir, "entry.png");
  fs.mkdirSync(outDir, { recursive: true });
  const sheet = buildPage();
  const png = encodePng(sheet);
  fs.writeFileSync(target, png);
  validate(target);
}

main();
