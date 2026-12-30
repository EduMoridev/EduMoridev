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

const ABOUT = [
  "I am the co-founder and front-end developer at Kronos, a startup building software that unifies scheduling platforms into one place.",
  "I work mainly with Next.js and TypeScript. When a project needs it, I also build back-end services with Java and Spring Boot.",
  "Outside Kronos, I build landing pages and company websites as a freelancer, from layout to deployment on Vercel. I am studying Software Engineering.",
];

// One panel each: project-<slug>.svg. Descriptions fit about 58 characters.
const PROJECTS = [
  { slug: "kronos", name: "Kronos", text: "Unified scheduling platform. I built the entire front end.", tags: ["Next.js", "TypeScript", "REST API"],
    icon: [".#.....#.", "#########", "#########", "#.......#", "#.#.#.#.#", "#.......#", "#.#.#.#.#", "#.......#", "#########"] },
  { slug: "usantossfps", name: "UsantossFps", text: "Website for a PC and mobile game optimization service.", tags: ["Freelance", "Next.js", "TypeScript", "Vercel"],
    icon: [".....##..", "....##...", "...##....", "..##.....", ".#######.", ".....##..", "....##...", "...##....", "..##....."] },
  { slug: "spring-auth", name: "Spring Auth", text: "Authentication with Spring Boot and Next.js.", tags: ["Java", "Spring Boot", "Next.js"],
    icon: ["..#####..", ".##...##.", ".#.....#.", ".#.....#.", "#########", "####.####", "###...###", "####.####", "#########"] },
  { slug: "penal-fronteira", name: "Penal Fronteira Calculator", text: "Real-time sentence calculator for FiveM roleplay servers.", tags: ["Next.js", "JavaScript"],
    icon: [".#######.", ".#.....#.", ".#.###.#.", ".#.....#.", ".#######.", ".##.#.##.", ".#######.", ".##.#.##.", ".#######."] },
  { slug: "store-inventory", name: "Store Inventory", text: "Command-line product catalog with text and CSV files.", tags: ["C"],
    icon: ["..#####..", ".#..#..#.", "#...#...#", "#########", "#.......#", "#..###..#", "#.......#", "#.......#", "#########"] },
  { slug: "zsl-installer", name: "ZSL Installer", text: "Installer for ZeroStackLabs.", tags: ["PowerShell"],
    icon: ["....#....", "....#....", "....#....", ".#..#..#.", "..#.#.#..", "...###...", "....#....", "#.......#", "#########"] },
];

const STACK = [
  ["FRONT-END", ["Next.js", "TypeScript", "React", "Vite", "Tailwind CSS", "JavaScript", "HTML", "CSS"]],
  ["BACK-END", ["Java", "Spring Boot", "Node.js", "REST API"]],
  ["SYSTEMS", ["Rust", "C", "PowerShell", "Python"]],
  ["IDEs", ["VS Code", "Visual Studio", "IntelliJ IDEA", "PyCharm", "Cursor", "Antigravity"]],
  ["TOOLS", ["Git", "GitHub", "GitHub Actions", "Docker", "Maven", "Vercel", "Figma", "Apidog", "Miro", "Trello", "Agile methodology"]],
];
// Candidates for the list above. Only add what you can explain in an interview:
// technical recruiters ask about whatever is highlighted.
//
// BACK-END   PostgreSQL, MySQL, JPA, Hibernate, JWT, Spring Security
//            (databases are the biggest gap today: Kronos stores bookings somewhere,
//            and that is the first question back-end recruiters ask)
// TESTING    JUnit, Jest, Vitest, Testing Library
//            (few juniors write tests; those who do stand out)
// TOOLS      Linux, Postman, Insomnia, Scrum, Kanban
//            ("Scrum" or "Kanban" says more than "Agile methodology")

const CONTACT = ["Open to junior developer or software engineer roles,", "full-time (CLT) or contract (PJ).", "Reach me on LinkedIn or by email."];
const BUTTONS = ["PORTFOLIO", "LINKEDIN", "EMAIL"]; // btn-<name>.svg; the links live in README.md

// Repositories left out of the language bars: this generator, and one that has its
// .next build committed (13 MB of generated JavaScript). Remove it from here once that folder is gone.
const SKIP_LANGUAGES = [USERNAME, "CalculadoraPenalFronteira"];

// Palette: greys only.
const BG = "#0a0a0a";
const OFF = "#1f1f1f"; // LED turned off
const LINE = "#333333";
const MUTED = "#a3a3a3";
const INK = "#ffffff";
const LEVELS = [OFF, "#5c5c5c", "#8a8a8a", "#b8b8b8", "#e6e6e6"]; // contribution levels 0-4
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

// Section heading: number, LED title and a line with a travelling light.
function heading(num, title) {
  const x = PAD + 46, from = x + (title.length * 6 - 1) * 5 + 24;
  return mono(num, PAD, 59, 20, MUTED) + leds(textRows(title), x, 34, 5, { cls: "wave", step: 0.04 }) +
    `<path d="M${from} 52H${W - PAD}" stroke="${LINE}" stroke-width="2"/>` +
    `<path class="trail" d="M${from} 52H${W - PAD}" stroke="${INK}" stroke-width="2" pathLength="100" stroke-dasharray="12 100" stroke-dashoffset="12"/>`;
}
const HEADING_CSS = `.trail{animation:trail 4s ease-in-out infinite}@keyframes trail{from{stroke-dashoffset:12}to{stroke-dashoffset:-100}}`;

function wrap(text, max) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const last = lines.length - 1;
    if (lines[last] && lines[last].length + 1 + word.length > max) lines.push(word);
    else lines[last] += (lines[last] ? " " : "") + word;
  }
  return lines;
}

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

function about() {
  const fs = 19, lh = 31, cw = fs * CHAR;
  const lines = ABOUT.flatMap((p, i) => [...(i ? [""] : []), ...wrap(p, Math.floor((W - 2 * PAD) / cw))]);
  let y = 128, t = 0.4, out = "", end;
  for (const line of lines) {
    if (!line) { y += lh * 0.55; continue; }
    const dur = n(line.length * 0.011);
    out += mono(line, PAD, y, fs, "#ededed") +
      `<g class="type" style="--w:${n(line.length * cw)}px;animation-duration:${dur}s;animation-delay:${n(t)}s;animation-timing-function:steps(${line.length})"><rect x="${PAD}" y="${n(y - 20)}" width="${W}" height="${lh - 3}" fill="${BG}"/><rect class="caret" style="animation-duration:${dur}s;animation-delay:${n(t)}s" x="${PAD}" y="${n(y - 17)}" width="11" height="22" fill="${INK}" opacity="0"/></g>`;
    end = [PAD + line.length * cw + 6, y];
    t += dur + 0.05; y += lh;
  }
  const h = Math.round(y + 14);
  const css = HEADING_CSS + `.type{transform:translateX(${W}px);animation:type 1s backwards}@keyframes type{from{transform:none}99.9%{transform:translateX(var(--w))}}.caret{animation:caret 1s}@keyframes caret{0%,99%{opacity:1}}`;
  return svg(h, css, heading("01", "ABOUT") + `<rect class="blink" x="${n(end[0])}" y="${n(end[1] - 17)}" width="11" height="22" fill="${INK}"/>` +
    `<clipPath id="c"><rect width="${W - 4}" height="${h}"/></clipPath><g clip-path="url(#c)">${out}</g>` + border(h), ABOUT.join(" "));
}

const strip = (num, title) => svg(104, HEADING_CSS, heading(num, title) + border(104), title);

function project({ name, text, tags, icon }, i) {
  const h = 148, pitch = 8, x = 144;
  const css = `.led{animation:led 2.4s ease-in-out infinite}@keyframes led{0%,55%,100%{opacity:1}25%{opacity:.25}}` +
    `.go{animation:go 2.4s ease-in-out infinite}@keyframes go{0%,60%,100%{transform:none}30%{transform:translate(6px,-6px)}}`;
  const body = board("i", PAD - 8, 38, 9, 9, pitch) + leds(icon.map((r) => r.replace(/\./g, " ")), PAD - 8, 38, pitch, { cls: "led", step: 0.12, phase: n(i * 0.3) }) +
    mono(name, x, 56, 29, INK, 'font-weight="700"') + mono(text, x, 89, 18, "#d4d4d4") + mono(tags.join("  /  "), x, 120, 17, MUTED) +
    `<path class="go" d="M812 62L832 42M815 42H832V59" fill="none" stroke="${INK}" stroke-width="3.5"/>` + border(h);
  return svg(h, css, body, `${name}: ${text}`);
}

function stack() {
  const fs = 18, x0 = 180, ph = 38, step = 0.17, count = STACK.reduce((sum, [, items]) => sum + items.length, 0);
  let y = 112, i = 0, body = heading("03", "STACK");
  for (const [label, items] of STACK) {
    body += mono(label, PAD, y + 25, 17, MUTED);
    let x = x0;
    for (const item of items) {
      const w = item.length * fs * CHAR + 28;
      if (x + w > W - PAD + 10) { x = x0; y += ph + 10; }
      const delay = `style="animation-delay:${n(i++ * step)}s"`;
      body += `<rect class="pill" ${delay} x="${n(x)}" y="${y}" width="${n(w)}" height="${ph}" rx="8" fill="#161616" stroke="#4a4a4a" stroke-width="1.5"/>` +
        mono(item, x + 14, y + 25, fs, "#f0f0f0", `class="ink" ${delay}`);
      x += w + 10;
    }
    y += ph + 24;
  }
  const h = y + 14, dur = n(count * step + 1);
  const css = HEADING_CSS + `.pill{animation:pill ${dur}s infinite}@keyframes pill{0%,14%,100%{fill:#161616}3%,8%{fill:#fff}}.ink{animation:ink ${dur}s infinite}@keyframes ink{0%,1.5%,11%,100%{fill:#f0f0f0}1.6%,10.9%{fill:#000}}`;
  return svg(h, css, body + border(h), STACK.map(([label, items]) => `${label}: ${items.join(", ")}`).join(". "));
}

// Rolling counters plus the languages of the public repositories, by bytes of code.
function numbers({ repos, sites, languages }) {
  const h = 330, pitch = 9, y = 146, digitH = 10 * pitch, tile = 134;
  const total = languages.reduce((sum, [, bytes]) => sum + bytes, 0);
  const digits = Array.from({ length: 10 }, (_, d) => leds(textRows(String(d)), 0, d * digitH, pitch)).join("");
  let body = `<defs><g id="digits">${digits}</g></defs>` + heading("04", "NUMBERS");
  [["REPOS", repos], ["LANGUAGES", languages.length], ["SITES LIVE", sites]].forEach(([label, value], i) => {
    const x = PAD + i * tile;
    [...String(value).padStart(2, "0")].forEach((digit, k) => {
      const dx = x + k * 6 * pitch;
      body += board(`d${i}${k}`, dx, y, 5, 7, pitch) + `<svg x="${dx}" y="${y}" width="${5 * pitch}" height="${7 * pitch}">` +
        `<g class="roll" style="--y:${-digit * digitH}px;transform:translateY(${-digit * digitH}px);animation-delay:${n(i * 0.35 + k * 0.18)}s"><use href="#digits"/></g></svg>`;
    });
    body += mono(label, x, y + 7 * pitch + 36, 17, MUTED);
  });
  const dots = 20, bp = 9, x0 = 474;
  languages.slice(0, 6).forEach(([name, bytes], i) => {
    const share = (bytes / total) * 100, by = 112 + i * 33, lit = Math.max(1, Math.round((share / 100) * dots));
    body += mono(name.slice(0, 11), x0, by + 14, 17, INK) + board(`l${i}`, x0 + 122, by, dots, 2, bp) +
      leds(["#".repeat(lit), "#".repeat(lit)], x0 + 122, by, bp, { cls: "fill", step: 0.06, phase: i * 0.15 }) +
      mono(share < 1 ? " <1%" : `${Math.round(share)}%`.padStart(4), W - PAD - 34, by + 14, 17, MUTED);
  });
  const css = HEADING_CSS + `.roll{animation:roll 9s cubic-bezier(.2,.8,.2,1) infinite}@keyframes roll{0%{transform:translateY(0)}18%,94%{transform:translateY(var(--y))}100%{transform:translateY(0)}}` +
    `.fill{animation:fill 5s infinite}@keyframes fill{0%{opacity:0}4%,100%{opacity:1}}`;
  return svg(h, css, body + border(h), `${repos} public repositories, ${languages.length} languages, ${sites} sites live. Main languages: ${languages.slice(0, 6).map(([l]) => l).join(", ")}`);
}

// Closed walk over the calendar that eats every active day: always goes to the nearest one left.
export function snakePath(days) {
  const left = new Set(days.filter((d) => d.level > 0).map((d) => `${d.week},${d.day}`));
  const start = [-2, 3], path = [start], eaten = new Map();
  let [x, y] = start;
  const walk = (tx, ty) => {
    while (x !== tx || y !== ty) {
      if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y);
      path.push([x, y]);
      if (left.delete(`${x},${y}`)) eaten.set(`${x},${y}`, path.length - 1);
    }
  };
  while (left.size) {
    let best, distance = Infinity;
    for (const key of left) {
      const [cx, cy] = key.split(",").map(Number), d = Math.abs(cx - x) + Math.abs(cy - y);
      if (d < distance) [best, distance] = [[cx, cy], d];
    }
    walk(...best);
  }
  const done = path.length - 1;
  walk(x, -2); walk(start[0], -2); walk(...start); // back home above the calendar
  return { path, eaten, done };
}

function activity(days) {
  const pitch = 15, size = 12, weeks = Math.max(...days.map((d) => d.week)) + 1;
  const x0 = (W - weeks * pitch + 3) / 2, y0 = 126, h = y0 + 7 * pitch + 56;
  const { path, eaten, done } = snakePath(days);
  const steps = path.length - 1, tick = 0.075, dur = n(steps * tick), at = (k) => +((k / steps) * 100).toFixed(3);
  let css = HEADING_CSS + `.glow{animation:glow 4s ease-in-out infinite}@keyframes glow{0%,16%,100%{fill:${OFF}}8%{fill:#3d3d3d}}`;

  // Only turning points are needed, the browser interpolates the straight parts.
  const frames = path.map(([x, y], k) => {
    const a = path[k - 1], b = path[k + 1];
    if (a && b && b[0] - x === x - a[0] && b[1] - y === y - a[1]) return "";
    return `${at(k)}%{transform:translate(${n(x0 + x * pitch)}px,${n(y0 + y * pitch)}px)}`;
  }).join("");
  css += `.snake{transform:translate(-40px,0);animation:snake ${dur}s linear infinite}@keyframes snake{${frames}}`;

  let cells = "", months = "", month = "", lastX = -99;
  for (const { week, day, level, date } of days) {
    const x = n(x0 + week * pitch), y = y0 + day * pitch, key = `${week},${day}`;
    cells += `<rect class="glow" style="animation-delay:${n(week * 0.05)}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="3" fill="${OFF}"/>`;
    if (eaten.has(key)) {
      const k = eaten.get(key), id = `e${week}_${day}`;
      css += `.${id}{animation:${id} ${dur}s linear infinite}@keyframes ${id}{0%,${at(k)}%{opacity:1}${at(k + 0.5)}%,${at(done + (steps - done) * 0.2)}%{opacity:0}100%{opacity:1}}`;
      cells += `<rect class="${id}" x="${x}" y="${y}" width="${size}" height="${size}" rx="3" fill="${LEVELS[level]}"/>`;
    }
    const name = new Date(`${date}T12:00:00Z`).toLocaleString("en", { month: "short", timeZone: "UTC" });
    if (day === 0 && name !== month) {
      month = name;
      if (x - lastX > 45 && x < W - PAD - 24) { months += mono(name, x, y0 + 7 * pitch + 20, 15, MUTED); lastX = x; }
    }
  }
  const snake = Array.from({ length: 7 }, (_, i) => {
    const inset = i * 0.6;
    return `<rect class="snake" style="animation-delay:${n(i * tick - dur)}s" x="${n(inset - 1)}" y="${n(inset - 1)}" width="${n(size + 2 - 2 * inset)}" height="${n(size + 2 - 2 * inset)}" rx="4" fill="${INK}" stroke="${BG}"/>`;
  }).reverse().join("");
  return svg(h, css, heading("05", "ACTIVITY") + months + cells + snake + border(h), "Contribution activity over the last year, eaten by a snake");
}

function contact() {
  const h = 268, pitch = 10, text = "SAY HELLO";
  const smile = [" ####### ", "#       #", "# #   # #", "# #   # #", "#       #", "# #   # #", "#  ###  #", "#       #", " ####### "];
  const body = board("c", PAD, 40, text.length * 6 - 1, 7, pitch, "#e8e8e8") + leds(textRows(text), PAD, 40, pitch, { fill: BG, cls: "wave", step: 0.04 }) +
    `<g class="nod">${leds(smile, 694, 58, 16, { fill: BG })}</g>` + CONTACT.map((line, i) => mono(line, PAD, 160 + i * 31, 19, BG)).join("") + edge(h);
  const css = `.nod{transform-origin:766px 130px;animation:nod 4s ease-in-out infinite}@keyframes nod{0%,50%,100%{transform:none}10%,30%{transform:rotate(-9deg)}20%,40%{transform:rotate(9deg)}}`;
  return svg(h, css, body, CONTACT.join(" "), W, INK);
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

export function parseCalendar(html) {
  const attr = (tag, name) => new RegExp(`${name}="([^"]+)"`).exec(tag)?.[1];
  const days = [...html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)].map(([tag]) => {
    const [, day, week] = /contribution-day-component-(\d+)-(\d+)/.exec(tag) ?? [];
    return { week: +week, day: +day, level: +attr(tag, "data-level"), date: attr(tag, "data-date") };
  }).filter((d) => d.date);
  if (!days.length) throw new Error("contribution calendar not found: GitHub probably changed the page");
  return days;
}

async function load() {
  const avatar = await get(`https://github.com/${USERNAME}.png?size=300`);
  // shortcut: one page of 100 repositories, paginate when there are more.
  const repos = (await (await get(`https://api.github.com/users/${USERNAME}/repos?per_page=100`)).json()).filter((r) => !r.fork);
  const bytes = {};
  for (const repo of repos) {
    if (SKIP_LANGUAGES.includes(repo.name)) continue;
    for (const [lang, size] of Object.entries(await (await get(repo.languages_url)).json())) bytes[lang] = (bytes[lang] ?? 0) + size;
  }
  return {
    avatar: `data:${avatar.headers.get("content-type")};base64,${Buffer.from(await avatar.arrayBuffer()).toString("base64")}`,
    days: parseCalendar(await (await get(`https://github.com/users/${USERNAME}/contributions`)).text()),
    repos: repos.length,
    sites: repos.filter((r) => r.homepage).length,
    languages: Object.entries(bytes).sort((a, b) => b[1] - a[1]),
  };
}

export function build(data) {
  return {
    "hero.svg": hero(data.avatar),
    "ticker.svg": ticker(),
    "about.svg": about(),
    "projects.svg": strip("02", "PROJECTS"),
    ...Object.fromEntries(PROJECTS.map((p, i) => [`project-${p.slug}.svg`, project(p, i)])),
    "stack.svg": stack(),
    "numbers.svg": numbers(data),
    "activity.svg": activity(data.days),
    "contact.svg": contact(),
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
