import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { disciplines } from "./disciplines";

const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      discipline: z.enum(disciplines),
      order: z.number().int().positive(),
      summary: z.string().min(1),
      tags: z.array(z.string().min(1)).min(1),
      cover: image(),
      logo: image().optional(),
      source: z.url({ protocol: /^https$/ }).optional(),
      evidence: z
        .object({ figure: image(), alt: z.string().min(1) })
        .optional(),
      challenges: z.number().int().positive().optional(),
    }),
});
export const collections = { projects };
