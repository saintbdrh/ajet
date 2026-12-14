import { z } from "zod";

const coordinate = z.number().int().min(-600).max(600);

export const elementStyleSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("text"),
    align: z.enum(["left", "center", "right", "justify"]).optional(),
    size: z.number().int().min(50).max(300).optional(),
    bold: z.boolean().optional(),
    x: coordinate.optional(),
    y: coordinate.optional(),
  }).strict(),
  z.object({
    kind: z.literal("image"),
    width: z.number().int().min(20).max(200).optional(),
    position: z.enum(["left", "center", "right"]).optional(),
    x: coordinate.optional(),
    y: coordinate.optional(),
  }).strict(),
]);

export type ElementStyle = z.infer<typeof elementStyleSchema>;

const pageSchema = z.string().max(180).regex(/^\/(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)?$/);
const targetSchema = z.string().max(240).regex(/^(?:text|photo):[A-Za-z0-9._:-]+:\d{1,5}$/);

export const elementStyleChangeSchema = z.object({
  page: pageSchema,
  target: targetSchema,
  style: elementStyleSchema.nullable(),
}).strict().refine(
  ({ target, style }) => style === null || style.kind === (target.startsWith("text:") ? "text" : "image"),
);

export const elementStyleBatchSchema = z.object({
  changes: z.array(elementStyleChangeSchema).min(1).max(200),
}).strict().refine(({ changes }) => {
  const keys = changes.map((change) => `${change.page}\u0000${change.target}`);
  return new Set(keys).size === keys.length;
});

export type ElementStyleRule = {
  page: string;
  target: string;
  style: ElementStyle;
};

export type ElementStyleChange = z.infer<typeof elementStyleChangeSchema>;

export function normalizeElementStyle(style: ElementStyle | null): ElementStyle | null {
  if (!style) return null;
  const normalized = Object.fromEntries(Object.entries(style).filter(([, value]) => value !== undefined)) as ElementStyle;
  if (normalized.x === 0) delete normalized.x;
  if (normalized.y === 0) delete normalized.y;
  if (normalized.kind === "text") {
    if (normalized.size === 100) delete normalized.size;
  } else {
    // "center" is a real choice: by default a narrowed photo sits at the start of its box.
    if (normalized.width === 100) delete normalized.width;
  }
  return Object.keys(normalized).length === 1 ? null : normalized;
}

export function elementStyleKey(page: string, target: string): string {
  return `${page}\u0000${target}`;
}
