import { it, expect } from "vitest";
import { expression } from "../src/studio/avatar";
it("reactions yield to fresh typing, inactivity and reduced motion", () => {
  expect(expression("enter", 300, true)).toBe("enter");
  expect(expression("typing", 100, true)).toBe("typing");
  expect(expression("typing", 1600, true)).toBe("idle");
  expect(expression("enter", 200, false)).toBe("poster");
});
