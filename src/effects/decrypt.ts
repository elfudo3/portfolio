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
    const progress = (performance.now() - start) / 460;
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
  const timer = window.setInterval(tick, 46);
  running.set(element, finish);
  tick();
}

export function setupHeadings() {
  const name = document.querySelector<HTMLElement>("#name .name-text")!;
  const original = name.textContent!;
  let aliasTimer = 0,
    returnTimer = 0;
  function reset() {
    clearTimeout(aliasTimer);
    clearTimeout(returnTimer);
    running.forEach((finish) => finish());
    name.textContent = original;
  }
  const intro = new IntersectionObserver((entries) => {
    if (!entries.at(-1)?.isIntersecting) {
      reset();
      return;
    }
    if (!enabled()) return;
    intro.disconnect();
    aliasTimer = window.setTimeout(() => {
      if (
        !enabled() ||
        document.hidden ||
        name.getBoundingClientRect().bottom <= 0
      )
        return;
      decrypt(name, "elfudo");
      returnTimer = window.setTimeout(() => decrypt(name, original), 2460);
    }, 3000);
  });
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
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reset();
  });
  document.addEventListener("motionchange", reset);
}
