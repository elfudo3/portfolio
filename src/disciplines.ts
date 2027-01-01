import type { Skill } from "./stack";
export const disciplines = ["software", "network", "data", "security"] as const;
export type Discipline = (typeof disciplines)[number];

export function selectedTape(fragment: string): Discipline {
  return (
    disciplines.find(
      (id) => fragment === "#" + id || fragment === "#" + id + "-work",
    ) ?? "software"
  );
}

export const tapes = {
  software: {
    label: "Software",
    serial: "SYS-01",
    role: "Software Engineer",
    intro:
      "I build developer tools, Linux simulations and web apps. I like getting close to the systems that make them work.",
    skills: [
      "Java",
      "Python",
      "C",
      "React",
      "Vue.js",
      "Spring Boot",
      "TypeScript",
      "Git",
      "Docker",
      "JavaScript",
    ],
  },
  network: {
    label: "Networks",
    serial: "NET-02",
    role: "Network Engineer",
    intro:
      "I build and manage my own home server, self-host applications and configure secure remote access across my devices.",
    skills: [
      "Linux",
      "RouterOS",
      "Docker",
      "DNS",
      "HTTPS",
      "Service isolation",
    ],
  },
  data: {
    label: "Data",
    serial: "DAT-03",
    role: "Data Scientist",
    intro:
      "I use data to explore questions about distant planets and medical images, and to understand where a model’s predictions fall short.",
    skills: [
      "Python",
      "PyTorch",
      "Pandas",
      "Exploratory analysis",
      "Visualisation",
      "Transfer learning",
      "Model evaluation",
    ],
  },
  security: {
    label: "Security",
    serial: "SEC-04",
    role: "Cybersecurity Practitioner",
    intro:
      "I practise web application penetration testing and work extensively with Linux. I’ve written three CTF challenges in digital forensics and cryptography.",
    skills: [
      "Python",
      "C",
      "Web penetration testing",
      "Linux",
      "Bash",
      "Digital forensics",
      "Cryptography",
      "CTF design",
    ],
  },
} satisfies Record<
  Discipline,
  {
    label: string;
    serial: string;
    role: string;
    intro: string;
    skills: Skill[];
  }
>;

export function stepTape(id: Discipline, delta: number): Discipline {
  const count = disciplines.length;
  return disciplines[
    (disciplines.indexOf(id) + (delta % count) + count) % count
  ];
}
