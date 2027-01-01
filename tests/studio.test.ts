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
    title: "Home Server & Self-Hosting",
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
import { introFrame, cameraFrame, playback } from "../src/studio/timing";
it("prints the status instantly, then waits with a blinking cursor", () => {
  expect(introFrame(499).text).toBe("");
  expect(introFrame(500).text).toBe("elfudo online.\n");
  expect(introFrame(500).cursor).toBe(true);
  expect(introFrame(1100).cursor).toBe(false);
  expect(introFrame(1800).text).toBe("elfudo online.\n");
  expect(introFrame(2500).text).toMatch(/\nWel/);
  expect(introFrame(5100).text).not.toContain("portfolio.");
  expect(introFrame(5200).text).toBe(
    "elfudo online.\nWelcome to my portfolio.",
  );
  expect(introFrame(6800).text).toBe(introFrame(5200).text);
});
it("reveals the avatar only as the camera pulls back", () => {
  expect(introFrame(0).zoom).toBe(1);
  expect(introFrame(6800).face).toBe(0);
  expect(introFrame(8200).face).toBeGreaterThan(0);
  expect(introFrame(9600).face).toBe(1);
  expect(introFrame(6800).zoom).toBe(1);
  expect(introFrame(8200).zoom).toBeCloseTo(0.5);
  expect(introFrame(9600).zoom).toBe(0);
});
it("uses elapsed milliseconds for camera and reversible playback", () => {
  expect(cameraFrame(0, 1, 900, 1800)).toBeCloseTo(0.5);
  expect(cameraFrame(0.5, 0, 1600, 1600)).toBe(0);
  expect(playback(900, false)).toEqual(playback(2900, true));
  expect(playback(3800, false).zoom).toBe(1);
  expect(playback(3800, true).zoom).toBe(0);
});
