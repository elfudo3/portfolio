import { disciplines } from "../disciplines";
export type Carry = {
  index: number;
  x: number;
  y: number;
  weight: number;
  tray: number;
};

export function tapeDrag(
  studio: HTMLElement,
  canvas: HTMLCanvasElement,
  update: () => void,
  position: (guide: HTMLElement) => void,
  release: (carry: Carry, accepted: boolean, button: HTMLAnchorElement) => void,
) {
  const guide = document.createElement("div");
  guide.className = "tray-guide";
  guide.setAttribute("aria-hidden", "true");
  guide.hidden = true;
  studio.append(guide);
  let gesture:
    | {
        id: number;
        button: HTMLAnchorElement;
        startX: number;
        startY: number;
        index: number;
        start: number;
        carry?: Carry;
      }
    | undefined;
  let suppress = false;
  function over(x: number, y: number) {
    const b = guide.getBoundingClientRect();
    return (
      x >= b.left - 14 &&
      x <= b.right + 14 &&
      y >= b.top - 14 &&
      y <= b.bottom + 14
    );
  }
  function finish(accept = false) {
    const active = gesture;
    if (!active) return;
    gesture = undefined;
    if (active.button.hasPointerCapture(active.id))
      active.button.releasePointerCapture(active.id);
    if (!active.carry) return;
    suppress = true;
    guide.hidden = true;
    delete studio.dataset.holding;
    release(active.carry, accept, active.button);
  }
  const cancel = () => finish();
  for (const [index, id] of disciplines.entries()) {
    const button = studio.querySelector<HTMLAnchorElement>(
      '[data-object="' + id + '"]',
    )!;
    button.draggable = false;
    button.title = "Click or drag into the player";
    button.addEventListener("pointerdown", (e) => {
      suppress = false;
      if (
        gesture ||
        !studio.dataset.ready ||
        studio.dataset.sequence ||
        !e.isPrimary ||
        e.button !== 0 ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      gesture = {
        id: e.pointerId,
        button,
        startX: e.clientX,
        startY: e.clientY,
        index,
        start: 0,
      };
      button.setPointerCapture(e.pointerId);
    });
    button.addEventListener("pointermove", (e) => {
      const g = gesture;
      if (!g || g.id !== e.pointerId) return;
      if (!g.carry) {
        if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < 7) return;
        g.start = performance.now();
        g.carry = { index, x: 0, y: 0, weight: 0, tray: 0 };
        studio.dataset.holding = id;
        position(guide);
        guide.hidden = false;
      }
      g.carry.x = e.clientX;
      g.carry.y = e.clientY;

      update();
    });
    button.addEventListener("pointerup", (e) => {
      if (gesture?.id === e.pointerId)
        finish(!!gesture.carry && over(e.clientX, e.clientY));
    });
    for (const event of ["pointercancel", "lostpointercapture"] as const)
      button.addEventListener(event, (e) => {
        if (gesture?.id === e.pointerId) cancel();
      });
    button.addEventListener("click", (e) => {
      if (suppress && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        suppress = false;
      }
    });
  }
  window.addEventListener("blur", cancel);
  window.addEventListener("resize", cancel);
  window.addEventListener(
    "keydown",
    (e) => {
      if (gesture && e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    },
    true,
  );
  document.addEventListener("visibilitychange", cancel);
  document.addEventListener("viewchange", cancel);
  canvas.addEventListener("webglcontextlost", cancel);
  return {
    refresh() {
      const carry = gesture?.carry;
      if (!carry) return;
      position(guide);
      guide.classList.toggle("over", over(carry.x, carry.y));
    },
    get current() {
      return gesture?.carry;
    },
    get age() {
      return performance.now() - (gesture?.start ?? 0);
    },
  };
}
