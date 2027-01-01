// Sequential glyph reveal adapted from React Bits Decrypted Text (David Haz).
// The original letter determines the cell width. Only the overlay scrambles.
const alphabet = "ABCDEF0123456789+*/#%";
const running = new Map<HTMLElement, () => void>();
const enabled = () => document.body.dataset.motion === "on";
function decrypt(element: HTMLElement, text: string) {
  running.get(element)?.();
  element.textContent = text;
  if (!enabled()) return;
  const cells: HTMLElement[] = [];
  const parts = text.split(/(\s+)/).map((word) => {
    if (!word.trim()) return document.createTextNode(word);
    const group = document.createElement("span");
    group.className = "cipher-word";
    for (const letter of word) {
      const cell = document.createElement("span");
      cell.textContent = letter;
      group.append(cell);
      cells.push(cell);
    }
    return group;
  });
  element.replaceChildren(...parts);
  const start = performance.now();
  function finish() {
    clearInterval(timer);
    element.textContent = text;
    running.delete(element);
  }
  function tick() {
    const progress = (performance.now() - start) / 920;
    if (progress >= 1 || !enabled()) {
      finish();
      return;
    }
    cells.forEach((cell, i) => {
      if (i < progress * cells.length) delete cell.dataset.glyph;
      else
        cell.dataset.glyph =
          alphabet[Math.floor(Math.random() * alphabet.length)];
    });
  }
  const timer = window.setInterval(tick, 92);
  running.set(element, finish);
  tick();
}

export function setupHeadings() {
  const name = document.querySelector<HTMLElement>("#name .name-text")!;
  const original = name.textContent!;
  let inView = false;
  let cycle: number | undefined;
  function syncName() {
    const play = enabled() && !document.hidden && inView;
    if (!play) {
      clearInterval(cycle);
      cycle = undefined;
      running.get(name)?.();
      name.textContent = original;
      return;
    }
    if (cycle !== undefined) return;
    let alias = false;
    cycle = window.setInterval(() => {
      alias = !alias;
      decrypt(name, alias ? "elfudo" : original);
    }, 3000);
  }
  const intro = new IntersectionObserver(
    (entries) => {
      inView = entries.at(-1)!.intersectionRatio >= 0.5;
      syncName();
    },
    { threshold: 0.5 },
  );
  intro.observe(name);
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting || target.closest(".incoming")) continue;
        observer.unobserve(target);
        const heading = target as HTMLElement;
        decrypt(heading, heading.textContent!.trim());
      }
    },
    { threshold: 0.35 },
  );
  document
    .querySelectorAll<HTMLElement>("h2,.work-title,.role-name")
    .forEach((el) => {
      el.setAttribute("aria-label", el.textContent!.trim());
      observer.observe(el);
    });
  document.addEventListener("tapechange", () => {
    const title = document.querySelector<HTMLElement>(
      ".tape:not([hidden]) .role-name",
    )!;
    observer.unobserve(title);
    decrypt(title, title.textContent!);
  });
  function syncPlayback() {
    if (document.hidden || !enabled()) running.forEach((finish) => finish());
    syncName();
  }
  document.addEventListener("visibilitychange", syncPlayback);
  document.addEventListener("motionchange", syncPlayback);
}
