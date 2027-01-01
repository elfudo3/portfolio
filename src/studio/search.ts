import { disciplines, tapes } from "../disciplines";
export interface Entry {
  id: string;
  title: string;
  discipline: string;
  tags: string[];
}
export type Link = { id: string; title: string };
const normal = (s: string) =>
  s.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const commands = [
  "help",
  "whoami",
  "ls",
  "projects",
  "experience",
  "contact",
  "clear",
  "home",
  "neofetch",
  "sudo",
  ...disciplines,
];
const collection = disciplines.map((id) => ({ id, title: tapes[id].label }));
const aliases: Record<string, string> = {
  home: "linux network dns routeros caddy cloudflare tunnel jellyfin homepage qbittorrent self hosting selfhosting home lab homelab",
  wabbit: "matching team",
  haemofood: "research iron",
  forensics: "ctf cybersecurity",
  cryptography: "ctf cybersecurity",
  classifier: "machine learning ai medical",
  exoplanets: "nasa planets",
};
export function complete(value: string, work: Entry[]) {
  const word = normal(value);
  if (!word) return value;
  const matches = [
    ...new Set([
      ...commands,
      ...work.map((p) => p.id),
      ...work.flatMap((p) => p.tags),
    ]),
  ].filter((v) => normal(v).startsWith(word));
  return matches.length === 1 ? matches[0] : value;
}
function oneEdit(a: string, b: string): boolean {
  if (a.length > b.length) return oneEdit(b, a);
  if (b.length - a.length > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + Number(a.length === b.length)) === b.slice(i + 1);
}
export function query(
  value: string,
  work: Entry[],
): { message: string; links: Link[]; go?: string } {
  const q = normal(value);
  const reply = (message: string, links: Link[] = [], go?: string) => ({
    message,
    links,
    go,
  });
  const profile = { id: "experience", title: "Experience & education" };
  const contact = { id: "links", title: "Contact" };
  switch (q) {
    case "clear":
    case "":
      return reply("");
    case "home":
      return reply("", [], "portfolio");
    case "ls":
    case "tapes":
      return reply("Choose a tape", collection);
    case "experience":
    case "education":
    case "background":
      return reply(profile.title, [profile], profile.id);
    case "contact":
      return reply(contact.title, [contact], contact.id);
    case "whoami":
      return reply(
        "Jakub Zeman · Computer Science at University of Galway · Incoming Tech Intern at Fidelity Investments",
        [profile, contact],
      );
    case "help":
      return reply(
        "Search a project or skill, or try whoami, ls, projects, experience, contact, clear or home.",
        [...collection, profile, contact],
      );
    case "neofetch":
      return reply(
        "▰▰▰  elfudo@galway  /  Jakub Zeman  /  Linux · Python · Java · C  /  4 tapes · " +
          work.length +
          " projects",
      );
    case "sudo":
      return reply("Nice try. You can have guest access.");
  }
  const tape = collection.find(
    (l) =>
      l.id === q ||
      normal(l.title) === q ||
      (["ctf", "cybersecurity"].includes(q) && l.id === "security"),
  );
  if (tape) return reply(tape.title, [tape], tape.id);
  const matches = work.filter(
    (p) =>
      q === "projects" ||
      normal([p.id, p.title, ...p.tags, aliases[p.id]].join(" ")).includes(q),
  );
  if (!matches.length && q.length >= 3) {
    const suggestion = work.find(
      (p) => oneEdit(q, normal(p.title)) || oneEdit(q, p.id),
    );
    if (suggestion)
      return reply("Did you mean this project?", [
        { id: "project-" + suggestion.id, title: suggestion.title },
      ]);
  }
  const links = matches.map((p) => ({ id: "project-" + p.id, title: p.title }));
  const exact = matches.find((p) => p.id === q || normal(p.title) === q);
  return links.length
    ? reply(
        links.length + " matching project" + (links.length === 1 ? "" : "s"),
        links,
        exact ? "project-" + exact.id : undefined,
      )
    : reply("No match. Try linux, Wabbit or help.");
}
