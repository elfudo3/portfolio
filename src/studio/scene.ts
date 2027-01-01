import type { Stage } from "./app";
export async function mount(
  studio: HTMLElement,
  input: HTMLInputElement,
  status: HTMLElement,
): Promise<Stage> {
  throw new Error("Scene unavailable " + studio.id + input.name + status.id);
}
