import { promises as dns } from "node:dns";
import { isIP } from "node:net";
import { BlockedUrlError, InvalidUrlError } from "./errors";

const BLOCKED_HOSTNAMES = new Set(["localhost"]);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return true; // 형식이 이상하면 안전한 쪽으로 차단한다.
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local (클라우드 메타데이터 169.254.169.254 포함)
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fe80")) return true; // link-local
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // unique local
  if (normalized.startsWith("::ffff:")) {
    return isPrivateIPv4(normalized.replace("::ffff:", ""));
  }
  return false;
}

// http/https, 사설/루프백/링크로컬 주소가 아닌 URL만 통과시킨다.
// 도메인은 실제로 DNS 조회를 해서 그 결과 IP까지 검사한다 (DNS 리바인딩 방지).
export async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new InvalidUrlError();
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new InvalidUrlError();
  }

  const hostname = url.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new BlockedUrlError();
  }

  const ipVersion = isIP(hostname);
  if (ipVersion === 4) {
    if (isPrivateIPv4(hostname)) throw new BlockedUrlError();
    return url;
  }
  if (ipVersion === 6) {
    if (isPrivateIPv6(hostname)) throw new BlockedUrlError();
    return url;
  }

  let addresses: { address: string; family: number }[];
  try {
    addresses = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new InvalidUrlError();
  }

  if (addresses.length === 0) {
    throw new InvalidUrlError();
  }

  for (const { address, family } of addresses) {
    if (family === 4 && isPrivateIPv4(address)) throw new BlockedUrlError();
    if (family === 6 && isPrivateIPv6(address)) throw new BlockedUrlError();
  }

  return url;
}
