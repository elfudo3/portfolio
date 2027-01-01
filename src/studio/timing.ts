export const PULLBACK_MS = 6800;
export const INTRO_MS = PULLBACK_MS + 2800;
export const TAPE_MS = 3800;
// Each line has its own rhythm. Absolute times keep dropped frames in sync.
function typeLine(text: string, start: number, end: number) {
  const rhythm = [115, 93, 72, 131, 81, 106, 92];
  let elapsed = 0;
  const beats = Array.from(text, (letter, i) => {
    elapsed += letter === " " ? 165 : rhythm[i % rhythm.length];
    return elapsed;
  });
  const times = beats.map((beat) => start + (end - start) * (beat / elapsed));
  return (ms: number) =>
    text.slice(0, times.filter((time) => time <= ms).length);
}

const statusLine = typeLine("elfudo online.", 1100, 2700);
const welcome = typeLine("Welcome to my portfolio.", 3300, 5900);
const clamp = (t: number) => Math.max(0, Math.min(1, t));
// Quintic easing starts and ends with zero velocity and acceleration.
export function ramp(elapsed: number, start: number, duration: number) {
  const t = clamp((elapsed - start) / duration);
  return t * t * t * (10 + t * (6 * t - 15));
}
export function cameraFrame(
  from: number,
  to: number,
  elapsed: number,
  duration: number,
) {
  return from + (to - from) * ramp(elapsed, 0, duration);
}
export function introFrame(ms: number) {
  return {
    power: ramp(ms, 0, 500),
    face: ramp(ms, 500, 600),
    text: statusLine(ms) + (ms >= 3300 ? "\n\n" + welcome(ms) : ""),
    cursor: ms >= 1100 && (ms - 1100) % 920 < 540,
    zoom: 1 - ramp(ms, PULLBACK_MS, INTRO_MS - PULLBACK_MS),
  };
}
export function playback(elapsed: number, reverse: boolean) {
  const ms = reverse ? TAPE_MS - elapsed : elapsed;
  return { ms, zoom: ramp(ms, 2200, 1600) };
}
