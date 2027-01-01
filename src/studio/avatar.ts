type Reaction = "idle" | "enter" | "typing";
export function expression(action: Reaction, elapsed: number, moving: boolean) {
  if (!moving) return "poster";
  return elapsed >= (action === "typing" ? 1400 : 3050) ? "idle" : action;
}
export function createAvatar(base: string, invalidate: () => void) {
  const poster = new Image();
  poster.onload = invalidate;
  poster.src = base + "avatar.png";
  function video(name: Reaction) {
    const el = document.createElement("video");
    el.muted = true;
    el.playsInline = true;
    el.loop = name !== "enter";
    el.preload = "none";
    el.src = base + name + ".mp4";
    return el;
  }
  const clips = {
    idle: video("idle"),
    typing: video("typing"),
    enter: video("enter"),
  };
  let current: HTMLVideoElement | undefined;
  let action: Reaction = "idle",
    start = 0,
    timer = 0,
    frame = 0;
  function sync() {
    clearTimeout(timer);
    const elapsed = performance.now() - start;
    const state = expression(
      action,
      elapsed,
      document.body.dataset.motion === "on" &&
        !document.hidden &&
        !document.body.hasAttribute("data-reading"),
    );
    if (state === "typing" || state === "enter")
      timer = window.setTimeout(
        sync,
        Math.ceil((state === "typing" ? 1400 : 3050) - elapsed),
      );
    const next = state === "poster" ? undefined : clips[state];
    if (current === next) return;
    current?.pause();
    current?.cancelVideoFrameCallback?.(frame);
    current = next;
    invalidate();
    if (!next) return;
    next.currentTime = 0;
    function update() {
      if (!next || current !== next) return;
      invalidate();
      frame = next.requestVideoFrameCallback(update);
    }
    if (typeof next.requestVideoFrameCallback === "function") update();
    else next.ontimeupdate = invalidate;
    void next.play().catch(() => {
      if (current === next) invalidate();
    });
  }
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("motionchange", sync);
  sync();
  return {
    sync,
    react(reaction: Reaction) {
      action = reaction;
      start = performance.now();
      sync();
    },
    draw(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
      const source =
        current && current.readyState >= 2
          ? current
          : poster.naturalWidth
            ? poster
            : null;
      if (!source) return;
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(source, x, y, size, size);
      ctx.restore();
    },
  };
}
