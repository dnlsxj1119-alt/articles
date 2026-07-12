import { FetchFailedError, UnsupportedContentTypeError } from "./errors";
import { assertPublicHttpUrl } from "./ssrf-guard";

const FETCH_TIMEOUT_MS = 15_000;
const MAX_HTML_BYTES = 5_000_000; // 5MB
const MAX_REDIRECTS = 5;
const USER_AGENT = "Mozilla/5.0 (compatible; NewsAnalysisBot/1.0; personal-use article extractor)";

// fetch()의 redirect:"follow"는 각 리다이렉트 홉을 검증할 수 없어 SSRF 가드를 우회당할 수 있다.
// 그래서 리다이렉트를 직접 따라가며 매 홉마다 assertPublicHttpUrl로 재검증한다.
async function fetchFollowingSafeRedirects(startUrl: URL): Promise<Response> {
  let currentUrl = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let res: Response;
    try {
      res = await fetch(currentUrl, {
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "TimeoutError") {
        throw new FetchFailedError("요청 시간이 초과되었습니다.");
      }
      throw new FetchFailedError("URL을 가져오지 못했습니다.");
    }

    const isRedirect = res.status >= 300 && res.status < 400;
    if (!isRedirect) {
      return res;
    }

    const location = res.headers.get("location");
    if (!location) {
      throw new FetchFailedError("리다이렉트 응답이 올바르지 않습니다.");
    }

    const nextUrl = new URL(location, currentUrl);
    currentUrl = await assertPublicHttpUrl(nextUrl.toString());
  }

  throw new FetchFailedError("리다이렉트가 너무 많습니다.");
}

export async function fetchArticleHtml(rawUrl: string): Promise<{ html: string; finalUrl: string }> {
  const url = await assertPublicHttpUrl(rawUrl);
  const res = await fetchFollowingSafeRedirects(url);

  if (!res.ok) {
    throw new FetchFailedError(`요청이 실패했습니다 (HTTP ${res.status}).`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
    throw new UnsupportedContentTypeError();
  }

  const contentLength = res.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_HTML_BYTES) {
    throw new FetchFailedError("페이지 용량이 너무 큽니다.");
  }

  const html = await res.text();
  if (html.length > MAX_HTML_BYTES) {
    throw new FetchFailedError("페이지 용량이 너무 큽니다.");
  }

  return { html, finalUrl: res.url || url.toString() };
}
