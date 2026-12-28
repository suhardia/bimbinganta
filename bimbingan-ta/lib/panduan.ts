import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const DIR = path.join(process.cwd(), "content", "panduan");

export type Bab = { slug: string; title: string; body: string };

export function listBab(): Bab[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(DIR, f), "utf8"));
      return { slug: f.replace(/^\d+-/, "").replace(/\.md$/, ""), title: String(data.title), body: content };
    });
}

export function getBab(slug: string) {
  const all = listBab();
  const i = all.findIndex((b) => b.slug === slug);
  if (i < 0) return null;
  return { bab: all[i], prev: all[i - 1] ?? null, next: all[i + 1] ?? null, all };
}
