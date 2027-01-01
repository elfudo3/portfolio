import { query, complete, type Entry } from "./search";
export function terminal(
  studio: HTMLElement,
  changed: (reaction: "typing" | "enter" | "idle") => void,
  navigate: (id: string) => void,
) {
  const input = studio.querySelector("input")!;
  // Native selection and scrolling handle editing. The block follows the
  // rendered text at the end of the line, including pasted Unicode.
  const cursor = studio.querySelector<HTMLElement>(".cursor")!;
  function syncCursor() {
    cursor.textContent = input.value;
    input.classList.toggle(
      "editing",
      input.selectionStart !== input.value.length ||
        input.selectionEnd !== input.value.length,
    );
  }
  for (const event of [
    "focus",
    "input",
    "select",
    "selectionchange",
    "keyup",
    "pointerup",
    "compositionend",
  ])
    input.addEventListener(event, syncCursor);
  input.addEventListener("compositionstart", () =>
    input.classList.add("editing"),
  );
  const feedback = studio.querySelector<HTMLElement>("#feedback")!;
  const status = feedback.querySelector("div")!;
  const results = feedback.querySelector(".matches")!;
  const work: Entry[] = Array.from(
    document.querySelectorAll<HTMLElement>(".project"),
    (article) => ({
      id: article.id.slice(8),
      title: article.querySelector(".project-title")!.textContent!.trim(),
      discipline: article.closest(".tape")!.id,
      tags: Array.from(
        article.querySelectorAll(".tags span"),
        (el) => el.textContent!,
      ),
    }),
  );
  const history: string[] = [];
  let pos = 0;
  function reset() {
    feedback.hidden = true;
    results.replaceChildren();
    status.textContent = "";
    input.value = "";
    syncCursor();
    changed("idle");
  }
  function run() {
    const value = input.value.trim();
    if (value && value !== history.at(-1)) history.push(value);
    if (history.length > 50) history.shift();
    pos = history.length;
    const { message, links, go } = query(value, work);
    input.value = "";
    syncCursor();
    status.textContent = message;
    feedback.hidden = !message || !!go;
    results.replaceChildren(
      ...links.map(({ id, title }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = title;
        const project = work.find((p) => "project-" + p.id === id);
        if (project) {
          const tag = document.createElement("small");
          tag.textContent = project.discipline.toUpperCase();
          button.append(tag);
        }
        button.onclick = () => navigate(id);
        return button;
      }),
    );
    changed(
      links.length || (message && !message.startsWith("No match"))
        ? "enter"
        : "idle",
    );
    if (go) navigate(go);
    else input.focus();
  }
  input.oninput = () => {
    feedback.hidden = true;
    pos = history.length;
    changed("typing");
  };
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      run();
    }
    if (
      e.key === "ArrowDown" &&
      !feedback.hidden &&
      results.firstElementChild
    ) {
      e.preventDefault();
      results.querySelector("button")!.focus();
      return;
    }
    if (e.key === "Tab" && !e.shiftKey) {
      const next = complete(input.value, work);
      if (next !== input.value) {
        e.preventDefault();
        input.value = next;
        syncCursor();
        changed("typing");
      }
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      pos = Math.min(
        history.length,
        Math.max(0, pos + (e.key === "ArrowUp" ? -1 : 1)),
      );
      feedback.hidden = true;
      input.value = history[pos] ?? "";
      syncCursor();
      changed("typing");
    }
  };
  results.addEventListener("keydown", (event) => {
    if (
      !(event instanceof KeyboardEvent) ||
      !(event.target instanceof HTMLElement)
    )
      return;
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const next =
      event.key === "ArrowUp"
        ? event.target.previousElementSibling
        : event.target.nextElementSibling;
    if (next instanceof HTMLElement) next.focus();
    else input.focus();
  });
  return { input, reset, status };
}
