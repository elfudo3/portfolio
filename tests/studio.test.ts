import { it, expect } from "vitest";
import { expression } from "../src/studio/avatar";
it("reactions yield to fresh typing, inactivity and reduced motion", () => {
  expect(expression("enter", 300, true)).toBe("enter");
  expect(expression("typing", 100, true)).toBe("typing");
  expect(expression("typing", 1600, true)).toBe("idle");
  expect(expression("enter", 200, false)).toBe("poster");
});
import { query, complete } from "../src/studio/search";
const work = [
  { id: "poca", title: "Póca", discipline: "software", tags: ["Java"] },
  {
    id: "home",
    title: "Home server architecture",
    discipline: "network",
    tags: ["Docker"],
  },
  {
    id: "terminal-trainer",
    title: "Terminal Trainer",
    discipline: "software",
    tags: ["Linux"],
  },
];
it("searches projects across tapes and resolves accented names", () => {
  expect(query(" linux ", work).links.map((l) => l.id)).toEqual([
    "project-home",
    "project-terminal-trainer",
  ]);
  expect(query("poca", work).links[0].id).toBe("project-poca");
  expect(query("ctf", work).links[0].id).toBe("security");
  expect(query("<script>", work).links).toEqual([]);
  expect(complete("wh", work)).toBe("whoami");
});
it("suggests the right project after one typo", () => {
  expect(query("termnal trainer", work).links).toEqual([
    { id: "project-terminal-trainer", title: "Terminal Trainer" },
  ]);
});
