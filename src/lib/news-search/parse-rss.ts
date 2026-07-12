import { JSDOM } from "jsdom";
import { NewsSearchParseError } from "./errors";
import type { RawNewsItem } from "./types";

function normalizeDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function textOf(el: Element, selector: string): string | null {
  const value = el.querySelector(selector)?.textContent?.trim();
  return value ? value : null;
}

// Google News RSS의 <item>들을 JSON으로 변환한다.
export function parseRssItems(xml: string): RawNewsItem[] {
  let dom: JSDOM;
  try {
    dom = new JSDOM(xml, { contentType: "text/xml" });
  } catch {
    throw new NewsSearchParseError();
  }

  const doc = dom.window.document;
  if (doc.querySelector("parsererror")) {
    throw new NewsSearchParseError();
  }

  const itemEls = Array.from(doc.querySelectorAll("item"));

  return itemEls
    .map((item) => ({
      title: textOf(item, "title") ?? "",
      link: textOf(item, "link") ?? "",
      source: textOf(item, "source"),
      publishedAt: normalizeDate(textOf(item, "pubDate")),
    }))
    .filter((item) => item.title && item.link);
}
