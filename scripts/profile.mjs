// Generates every SVG panel of the profile README: a black and white LED board.
// No dependencies, only Node 20+.
//
//   node scripts/profile.mjs dist
//
// If GitHub cannot be reached the script fails on purpose: the workflow then skips
// the publish step and the panels from the previous run stay online.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// ============================== CONFIGURATION ==============================
const USERNAME = "EduMoridev";
const NAME = ["EDUARDO", "MORISHITA"]; // A-Z, 0-9, space, - . / :
const ROLES = [
  "Front-end Developer",
  "Co-founder at Kronos",
  "Next.js + TypeScript",
  "Software Eng. student",
];
const TICKER = ["NEXT.JS", "TYPESCRIPT", "REACT", "JAVA", "SPRING BOOT", "RUST"];

const BUTTONS = ["PORTFOLIO", "LINKEDIN", "EMAIL"]; // btn-<name>.svg; the links live in README.md

// Palette: greys only.
const BG = "#0a0a0a";
const OFF = "#1f1f1f"; // LED turned off
const LINE = "#333333";
const MUTED = "#a3a3a3";
const INK = "#ffffff";
// ==========================================================================

const W = 880;
const PAD = 44;
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', monospace";

const FONT = {
  A: " ### |#   #|#   #|#####|#   #|#   #|#   #", B: "#### |#   #|#   #|#### |#   #|#   #|#### ",
  C: " ### |#   #|#    |#    |#    |#   #| ### ", D: "#### |#   #|#   #|#   #|#   #|#   #|#### ",
  E: "#####|#    |#    |#### |#    |#    |#####", F: "#####|#    |#    |#### |#    |#    |#    ",
  G: " ### |#   #|#    |# ###|#   #|#   #| ####", H: "#   #|#   #|#   #|#####|#   #|#   #|#   #",
  I: " ### |  #  |  #  |  #  |  #  |  #  | ### ", J: "  ###|   # |   # |   # |   # |#  # | ##  ",
  K: "#   #|#  # |# #  |##   |# #  |#  # |#   #", L: "#    |#    |#    |#    |#    |#    |#####",
  M: "#   #|## ##|# # #|# # #|#   #|#   #|#   #", N: "#   #|##  #|# # #|#  ##|#   #|#   #|#   #",
  O: " ### |#   #|#   #|#   #|#   #|#   #| ### ", P: "#### |#   #|#   #|#### |#    |#    |#    ",
  Q: " ### |#   #|#   #|#   #|# # #|#  # | ## #", R: "#### |#   #|#   #|#### |# #  |#  # |#   #",
  S: " ####|#    |#    | ### |    #|    #|#### ", T: "#####|  #  |  #  |  #  |  #  |  #  |  #  ",
  U: "#   #|#   #|#   #|#   #|#   #|#   #| ### ", V: "#   #|#   #|#   #|#   #|#   #| # # |  #  ",
  W: "#   #|#   #|#   #|# # #|# # #|# # #| # # ", X: "#   #|#   #| # # |  #  | # # |#   #|#   #",
  Y: "#   #|#   #| # # |  #  |  #  |  #  |  #  ", Z: "#####|    #|   # |  #  | #   |#    |#####",
  0: " ### |#   #|#  ##|# # #|##  #|#   #| ### ", 1: "  #  | ##  |  #  |  #  |  #  |  #  | ### ",
  2: " ### |#   #|    #|   # |  #  | #   |#####", 3: "#####|   # |  #  |   # |    #|#   #| ### ",
  4: "   # |  ## | # # |#  # |#####|   # |   # ", 5: "#####|#    |#### |    #|    #|#   #| ### ",
  6: "  ## | #   |#    |#### |#   #|#   #| ### ", 7: "#####|    #|   # |  #  | #   | #   | #   ",
  8: " ### |#   #|#   #| ### |#   #|#   #| ### ", 9: " ### |#   #|#   #| ####|    #|   # | ##  ",
  " ": "     |     |     |     |     |     |     ", "-": "     |     |     |#####|     |     |     ",
  ".": "     |     |     |     |     |     |  #  ", "/": "    #|    #|   # |  #  | #   |#    |#    ",
  ":": "     |  #  |     |     |     |  #  |     ", "*": "     |  #  | ### |#####| ### |  #  |     ",
};

// ------------------------------ drawing helpers ------------------------------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (v) => +v.toFixed(2);

// Monospace text. textLength keeps the width identical whatever font the visitor has.
const CHAR = 0.6;
const mono = (s, x, y, size, fill = INK, attrs = "") =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" textLength="${n(s.length * size * CHAR)}" xml:space="preserve" ${attrs}>${esc(s)}</text>`;

const textRows = (s) => Array.from({ length: 7 }, (_, r) => [...s].map((c) => FONT[c].split("|")[r]).join(" "));

// Lit LEDs, one <path> per column so a column can move on its own.
// Each dot is a near zero-length line with round caps, far smaller than a <circle>.
function leds(rows, x, y, pitch, { fill = INK, cls = "", step = 0, phase = 0 } = {}) {
  let out = "";
  for (let c = 0; c < rows[0].length; c++) {
    const d = rows.map((row, r) => (row[c] === "#" ? `M${n(x + (c + 0.5) * pitch)} ${n(y + (r + 0.5) * pitch)}h.01` : "")).join("");
    if (d) out += `<path d="${d}"${cls ? ` class="${cls}" style="animation-delay:${n(phase + c * step)}s"` : ""}/>`;
  }
  return `<g fill="none" stroke="${fill}" stroke-width="${n(pitch * 0.8)}" stroke-linecap="round">${out}</g>`;
}

// Unlit LEDs behind a text, aligned with leds().
const board = (id, x, y, cols, rows, pitch, fill = OFF) =>
  `<pattern id="${id}" x="${n(x)}" y="${n(y)}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse"><circle cx="${pitch / 2}" cy="${pitch / 2}" r="${n(pitch * 0.4)}" fill="${fill}"/></pattern>` +
  `<rect x="${n(x)}" y="${n(y)}" width="${n(cols * pitch)}" height="${n(rows * pitch)}" fill="url(#${id})"/>`;

const border = (h, w = W) => `<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="14" fill="none" stroke="${LINE}" stroke-width="1.5"/>`;

// White panels need an edge on GitHub's light theme.
const edge = (h) => `<rect x="1.5" y="1.5" width="${W - 3}" height="${h - 3}" rx="14" fill="none" stroke="${BG}" stroke-width="3"/>`;

// Every animation is CSS and every element rests in its finished state,
// so visitors with "reduce motion" get a complete, still image.
const svg = (h, css, body, label, w = W, bg = BG) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" font-family="${MONO}">` +
  `<style>.wave{animation:wave 5s ease-in-out infinite}@keyframes wave{0%,14%,100%{transform:none}7%{transform:translateY(-7px)}}` +
  `.blink{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}${css}` +
  `@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` +
  `<rect width="${w}" height="${h}" rx="15" fill="${bg}"/>${body}</svg>`;

// ------------------------------ panels ------------------------------
function hero(avatar) {
  const h = 430, width = 451, ax = 522, ay = 52, size = 326;
  const p1 = width / (NAME[0].length * 6 - 1), p2 = width / (NAME[1].length * 6 - 1);
  const y1 = 104, y2 = y1 + 7 * p1 + 22, yRole = Math.round(y2 + 7 * p2 + 52);
  const slot = 3.6, total = ROLES.length * slot, fs = 25;
  const pct = (seconds) => n((seconds / total) * 100);

  // Each role is uncovered letter by letter, held, then covered again.
  const roles = ROLES.map((role, i) => {
    const w = role.length * fs * CHAR, delay = n(i * slot - total);
    return `<g class="role" ${i ? 'opacity="0"' : ""} style="animation-delay:${delay}s">${mono(role, PAD + 28, yRole, fs, INK, 'font-weight="700"')}` +
      `<g class="cover" style="--w:${n(w)}px;transform:translateX(${n(w)}px);animation-delay:${delay}s;animation-timing-function:steps(${role.length})">` +
      `<rect x="${PAD + 28}" y="${yRole - 26}" width="${n(w + 20)}" height="36" fill="${BG}"/><rect x="${PAD + 30}" y="${yRole - 21}" width="13" height="26" fill="${INK}"/></g></g>`;
  }).join("");

  // The avatar is cut into bands that slip sideways now and then.
  const bands = 6, bh = size / bands;
  const slices = Array.from({ length: bands }, (_, i) =>
    `<clipPath id="b${i}"><rect x="${ax - 30}" y="${n(ay + i * bh)}" width="${size + 60}" height="${n(bh + 0.3)}"/></clipPath>` +
    `<g clip-path="url(#b${i})"><g class="slip" style="--x:${[14, -22, 9, -12, 24, -16][i]}px;animation-delay:${n(2 + (i % 3) * 0.07)}s"><use href="#av"/></g></g>`).join("");

  const css = `.role{animation:role ${total}s steps(1) infinite}@keyframes role{0%{opacity:1}${pct(slot)}%,100%{opacity:0}}` +
    `.cover{animation:cover ${total}s infinite}@keyframes cover{0%{transform:translateX(0)}${pct(1)}%,${pct(3)}%{transform:translateX(var(--w))}${pct(3.5)}%,100%{transform:translateX(0)}}` +
    `.slip{animation:slip 6s steps(1) infinite}@keyframes slip{0%,3.5%,100%{transform:none}1%{transform:translateX(var(--x))}2%{transform:translateX(calc(var(--x)*-.6))}}` +
    `.scan{animation:scan 5s linear infinite}@keyframes scan{0%{transform:translateY(0);opacity:0}8%,92%{opacity:.9}100%{transform:translateY(${size}px);opacity:0}}` +
    `.light{animation:light 14s ease-in-out infinite}@keyframes light{0%,100%{transform:none}33%{transform:translate(520px,170px)}66%{transform:translate(150px,300px)}}`;

  const channels = (slope, intercept) => `<feComponentTransfer>${["R", "G", "B"].map((c) => `<feFunc${c} type="linear" slope="${slope}" intercept="${intercept}"/>`).join("")}</feComponentTransfer>`;
  const body =
    // dot grid lit by a wandering spotlight
    `<defs><pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="1.4" fill="#6b6b6b"/></pattern>` +
    `<radialGradient id="spot"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>` +
    `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${h}"><rect width="${W}" height="${h}" fill="#1c1c1c"/><circle class="light" cx="120" cy="60" r="210" fill="url(#spot)"/></mask>` +
    // halftone: average the photo with a dot screen, then push the contrast
    `<pattern id="screen" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#000"/><circle cx="2.5" cy="2.5" r="3.4" fill="url(#spot)"/></pattern>` +
    `<filter id="grey" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="saturate" values="0"/>${channels(2.4, -0.3)}</filter>` +
    `<filter id="press" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1">${channels(8, -4)}</filter>` +
    `<clipPath id="round"><circle cx="${ax + size / 2}" cy="${ay + size / 2}" r="${size / 2 - 1}"/></clipPath>` +
    `<g id="av" clip-path="url(#round)"><g filter="url(#press)"><image filter="url(#grey)" href="${avatar}" x="${ax}" y="${ay}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice"/>` +
    `<rect x="${ax}" y="${ay}" width="${size}" height="${size}" fill="url(#screen)" opacity=".5"/></g></g></defs>` +
    `<rect width="${W}" height="${h}" rx="15" fill="url(#grid)" mask="url(#m)"/>` +
    mono(`@${USERNAME}`, PAD, 76, 20, MUTED) +
    board("n1", PAD, y1, NAME[0].length * 6 - 1, 7, p1) + leds(textRows(NAME[0]), PAD, y1, p1, { cls: "wave", step: 0.035 }) +
    board("n2", PAD, y2, NAME[1].length * 6 - 1, 7, p2) + leds(textRows(NAME[1]), PAD, y2, p2, { cls: "wave", step: 0.027, phase: 0.5 }) +
    `<rect x="${PAD - 6}" y="${yRole - 32}" width="470" height="46" fill="${BG}"/>` + mono(">", PAD, yRole, fs, MUTED, 'font-weight="700"') + roles +
    `<rect x="${PAD}" y="${h - 76}" width="196" height="38" rx="19" fill="${INK}"/><circle class="blink" cx="${PAD + 22}" cy="${h - 57}" r="6" fill="${BG}"/>` +
    mono("OPEN TO WORK", PAD + 40, h - 50.5, 19, BG, 'font-weight="700"') +
    slices + `<rect class="scan" x="${ax - 10}" y="${ay}" width="${size + 20}" height="2" fill="${INK}" opacity="0"/>` + border(h);
  return svg(h, css, body, `${NAME.join(" ")}, ${ROLES.join(", ")}`);
}

// White band with the main technologies running through it.
function ticker() {
  const h = 96, pitch = 7, rows = textRows(TICKER.join(" * ") + " * ").map((r) => r + " ");
  const width = rows[0].length * pitch;
  const css = `.run{animation:run ${n(width / 90)}s linear infinite}@keyframes run{to{transform:translateX(-${width}px)}}`;
  const body = board("t", 0, 6, Math.ceil(W / pitch), 12, pitch, "#ebebeb") +
    `<clipPath id="c"><rect width="${W}" height="${h}" rx="15"/></clipPath><g clip-path="url(#c)"><g class="run"><g id="t1">${leds(rows, 0, 6 + 2 * pitch, pitch, { fill: BG })}</g>` +
    Array.from({ length: Math.ceil(W / width) }, (_, i) => `<use href="#t1" x="${(i + 1) * width}"/>`).join("") + `</g></g>` + edge(h);
  return svg(h, css, body, TICKER.join(", "), W, INK);
}

function button(label) {
  const w = 280, h = 76, fs = 23, tw = label.length * fs * CHAR, x = (w - tw - 30) / 2;
  const css = `.go{animation:go 2s ease-in-out infinite}@keyframes go{0%,60%,100%{transform:none}30%{transform:translate(4px,-4px)}}`;
  return svg(h, css, mono(label, x, 46, fs, INK, 'font-weight="700"') +
    `<path class="go" d="M${n(x + tw + 14)} 46l16-16m-13 0h13v13" fill="none" stroke="${INK}" stroke-width="3"/>` + border(h, w), label, w);
}

// ------------------------------ GitHub data ------------------------------
async function get(url) {
  const auth = url.startsWith("https://api.github.com/") && process.env.GITHUB_TOKEN;
  const res = await fetch(url, { headers: auth ? { Authorization: `Bearer ${auth}` } : {}, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

async function load() {
  const avatar = await get(`https://github.com/${USERNAME}.png?size=300`);
  return {
    avatar: `data:${avatar.headers.get("content-type")};base64,${Buffer.from(await avatar.arrayBuffer()).toString("base64")}`,
  };
}

export function build(data) {
  return {
    "hero.svg": hero(data.avatar),
    "ticker.svg": ticker(),
    ...Object.fromEntries(BUTTONS.map((b) => [`btn-${b.toLowerCase()}.svg`, button(b)])),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] ?? "dist";
  const files = build(await load());
  mkdirSync(out, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(out, name), content);
    console.log(`ok -> ${name} (${Math.ceil(content.length / 1024)} KB)`);
  }
}
