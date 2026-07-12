import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MissingSupabaseConfigError } from "./errors";

// service role 키를 쓰는 클라이언트다. 절대 클라이언트 컴포넌트에서 import하지 말 것 —
// "server-only"가 실수로 브라우저 번들에 섞여 들어가면 빌드 타임에 에러를 낸다.
let cachedClient: SupabaseClient | null = null;

export function getSupabaseServerClient(): SupabaseClient {
  // 끝에 슬래시가 붙어 있으면 REST 경로가 이중 슬래시로 깨지므로 제거한다.
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new MissingSupabaseConfigError();
  }

  if (!cachedClient) {
    cachedClient = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return cachedClient;
}
