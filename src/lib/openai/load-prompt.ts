import "server-only";
import fs from "node:fs";
import path from "node:path";

const cache = new Map<string, string>();

export function loadPrompt(name: string): string {
  const cached = cache.get(name);
  if (cached !== undefined) return cached;

  const filePath = path.join(process.cwd(), "prompts", `${name}.md`);
  const content = fs.readFileSync(filePath, "utf-8").trimEnd();
  cache.set(name, content);
  return content;
}
