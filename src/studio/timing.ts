export const INTRO_MS = 9600;
export const TAPE_MS = 3800;
export const greeting =
  "Hi, I’m Jakub Zeman.\n\nComputer Science · Galway\nIncoming Tech Intern\n@ Fidelity Investments\n\nWelcome to my workstation.";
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
    text: greeting.slice(
      0,
      Math.floor(greeting.length * clamp((ms - 1100) / 4500)),
    ),
    zoom: 1 - ramp(ms, 6800, 2800),
  };
}
export function playback(elapsed: number, reverse: boolean) {
  const ms = reverse ? TAPE_MS - elapsed : elapsed;
  return { ms, zoom: ramp(ms, 2200, 1600) };
}
