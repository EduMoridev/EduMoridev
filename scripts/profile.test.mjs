// Run with: node --test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { build, parseCalendar, snakePath } from "./profile.mjs";

const days = Array.from({ length: 371 }, (_, i) => ({
  week: Math.floor(i / 7),
  day: i % 7,
  level: i % 9 === 0 ? 1 + (i % 4) : 0,
  date: new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10),
}));

test("the snake moves one cell at a time, eats every active day and returns home", () => {
  for (const calendar of [days, days.map((d) => ({ ...d, level: 0 })), days.map((d) => ({ ...d, level: 4 }))]) {
    const { path, eaten } = snakePath(calendar);
    for (let k = 1; k < path.length; k++) assert.equal(Math.abs(path[k][0] - path[k - 1][0]) + Math.abs(path[k][1] - path[k - 1][1]), 1);
    assert.equal(eaten.size, calendar.filter((d) => d.level).length);
    assert.deepEqual(path.at(-1), path[0]);
  }
});

test("the calendar parser reads GitHub's markup and refuses a page without it", () => {
  const td = '<td tabindex="0" data-date="2026-01-04" id="contribution-day-component-0-1" data-level="3" role="gridcell" class="ContributionCalendar-day"></td>';
  assert.deepEqual(parseCalendar(td), [{ week: 1, day: 0, level: 3, date: "2026-01-04" }]);
  assert.throws(() => parseCalendar("<html></html>"));
});

const files = build({ avatar: "data:,", days, repos: 15, sites: 3, languages: [["TypeScript", 900], ["C", 5]] });

test("panels are complete and greyscale only", () => {
  for (const [name, content] of Object.entries(files)) {
    assert.doesNotMatch(content, /NaN|undefined/, name);
    for (const [, hex] of content.matchAll(/[":]#([0-9a-f]{3}(?:[0-9a-f]{3})?)\b/gi)) {
      const [r, g, b] = hex.length === 3 ? hex : hex.match(/../g);
      assert.ok(r === g && g === b, `${name} uses #${hex}`);
    }
  }
});

test("README uses only panels that exist", () => {
  const used = [...readFileSync(new URL("../README.md", import.meta.url), "utf8").matchAll(/\/output\/([\w-]+\.svg)/g)].map((m) => m[1]);
  assert.ok(used.length);
  assert.deepEqual([...new Set(used)].filter((name) => !files[name]), []);
});
