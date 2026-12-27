import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Never trust browser flags or a caller-supplied user id for a paid request. */
export async function canUsePaidAi(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  return !error && data === true;
}

/** Check the bearer with Supabase Auth and then the user's actual admin role. */
export async function checkPaidAiRequest(request: Request): Promise<Response | null> {
  const bearer = request.headers.get("authorization")?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
  if (!bearer) return new Response("يرجى تسجيل دخول المسؤول أولاً", { status: 401 });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return new Response("خدمة التحقق غير متاحة مؤقتًا", { status: 503 });
  try {
    const client = createClient<Database>(url, key, {
      global: { headers: { Authorization: `Bearer ${bearer}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await client.auth.getUser(bearer);
    if (error || !data.user?.id)
      return new Response("جلسة غير صالحة، يرجى تسجيل الدخول مجددًا", { status: 401 });
    if (!(await canUsePaidAi(client, data.user.id)))
      return new Response("هذه الأداة متاحة للمسؤول فقط", { status: 403 });
    return null;
  } catch {
    return new Response("تعذر التحقق من الصلاحيات", { status: 503 });
  }
}
