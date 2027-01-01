import { query, complete, type Entry } from "./search";
export function terminal(
  studio: HTMLElement,
  changed: (reaction: "typing" | "enter" | "idle") => void,
  navigate: (id: string) => void,
) {
  const input = studio.querySelector("input")!;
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
    changed("idle");
  }
  function run() {
    const value = input.value.trim();
    if (value && value !== history.at(-1)) history.push(value);
    if (history.length > 50) history.shift();
    pos = history.length;
    const { message, links, go } = query(value, work);
    input.value = "";
    status.textContent = message;
    feedback.hidden = !message || !!go;
    results.replaceChildren(
      ...links.map(({ id, title }) => {
        const a = document.createElement("a");
        a.href = "#" + id;
        a.textContent = title;
        return a;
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
      results.querySelector("a")!.focus();
      return;
    }
    if (e.key === "Tab" && !e.shiftKey) {
      const next = complete(input.value, work);
      if (next !== input.value) {
        e.preventDefault();
        input.value = next;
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
      changed("typing");
    }
  };
  studio.querySelector<HTMLButtonElement>("#send")!.onclick = run;
  return { input, reset, status };
}
