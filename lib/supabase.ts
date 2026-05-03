/**
 * lib/supabase.ts
 *
 * 클라이언트 사이드 Supabase 싱글톤 인스턴스.
 *
 * - NEXT_PUBLIC_* 환경 변수를 사용하므로 브라우저에서 안전하게 사용 가능합니다.
 * - 서버 컴포넌트 / API Route에서 사용할 서버 전용 클라이언트는
 *   추후 lib/supabase.server.ts 로 분리합니다.
 *
 * 사용법:
 *   import { supabase } from "@/lib/supabase";
 *   const { data, error } = await supabase.from("projects").select("*");
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnon) {
  // 빌드 타임에는 throw하지 않고 경고만 출력한다.
  // 실제 DB 호출 시점에 Supabase 클라이언트가 에러를 반환하므로
  // 개발 중 환경 변수 없이도 UI 작업이 가능하다.
  console.warn(
    "[Supabase] 환경 변수가 설정되지 않았습니다. " +
      ".env.local에 NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_ANON_KEY를 추가해 주세요."
  );
}

export const supabase = createClient(
  supabaseUrl  ?? "https://placeholder.supabase.co",
  supabaseAnon ?? "placeholder-anon-key"
);
