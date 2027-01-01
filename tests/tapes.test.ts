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
  const chunks = readdirSync("dist/_astro").filter((file) =>
    file.endsWith(".js"),
  );
  const size = (files: string[]) =>
    files.reduce(
      (n, file) => n + gzipSync(readFileSync("dist/_astro/" + file)).length,
      0,
    );
  const deferred = chunks.filter((f) => f.startsWith("scene."));
  expect(deferred).toHaveLength(1);
  expect(size(chunks.filter((f) => !deferred.includes(f)))).toBeLessThan(
    30 * 1024,
  );
  expect(size(deferred)).toBeLessThan(190 * 1024);
  const media = readdirSync("public/studio").reduce(
    (n, f) => n + readFileSync("public/studio/" + f).length,
    0,
  );
  expect(media + size(chunks)).toBeLessThan(5 * 1024 * 1024);
});
it("wraps seamlessly at either end of the collection", () => {
  expect(stepTape("software", -1)).toBe("security");
  expect(stepTape("security", 1)).toBe("software");
});
