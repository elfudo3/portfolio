import { describe, it, expect } from "vitest";
import { disciplines, selectedTape, stepTape } from "../src/disciplines";
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
describe("permalinks", () => {
  it.each(disciplines)("selects %s and its work anchor", (id) => {
    expect(selectedTape("#" + id)).toBe(id);
    expect(selectedTape("#" + id + "-work")).toBe(id);
  });
  it.each(["", "#unknown", "#data-extra", "#about"])(
    "falls back on %s",
    (hash) => {
      expect(selectedTape(hash)).toBe("software");
    },
  );
});
it("serves external scripts and styles under the static CSP and script budget", () => {
  const html = readFileSync("dist/index.html", "utf8");
  expect(html).not.toMatch(/<style| style=|<script(?![^>]+ src=)/i);
  const size = readdirSync("dist/_astro")
    .filter((file) => file.endsWith(".js"))
    .reduce(
      (n, file) => n + gzipSync(readFileSync("dist/_astro/" + file)).length,
      0,
    );
  expect(size).toBeLessThan(30 * 1024);
});
it("wraps seamlessly at either end of the collection", () => {
  expect(stepTape("software", -1)).toBe("security");
  expect(stepTape("security", 1)).toBe("software");
});
