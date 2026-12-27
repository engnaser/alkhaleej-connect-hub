import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link, useNavigate } from "@tanstack/react-router";
import { LockKeyhole, Loader2 } from "lucide-react";

export function PaidAiAccess({
  loading,
  path,
}: {
  loading: boolean;
  path: "/image-generator" | "/marketing-writer";
}) {
  const navigate = useNavigate();
  const [switchError, setSwitchError] = useState(false);
  async function switchAccount() {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      setSwitchError(true);
      return;
    }
    navigate({ to: "/auth", search: { next: path } });
  }
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
      {loading ? (
        <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-primary" />
      ) : (
        <LockKeyhole className="mx-auto mb-4 h-8 w-8 text-primary" />
      )}
      <h2 className="text-xl font-black text-foreground">
        {loading ? "التحقق من الصلاحيات..." : "أداة خاصة بالمسؤول"}
      </h2>
      {!loading && (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            هذه الأداة تستخدم رصيد الذكاء الاصطناعي المدفوع، وهي متاحة لحساب المسؤول فقط.
          </p>
          <Link
            to="/auth"
            search={{ next: path }}
            className="mt-5 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground"
          >
            دخول المسؤول
          </Link>
          <button
            type="button"
            className="mx-auto mt-3 block text-xs text-muted-foreground underline"
            onClick={switchAccount}
          >
            تبديل الحساب الحالي
          </button>
          {switchError && (
            <p className="mt-2 text-sm text-destructive">
              تعذر تبديل الحساب، يرجى المحاولة لاحقًا.
            </p>
          )}
          {path === "/image-generator" && (
            <Link to="/pollinations-image" className="mt-3 block text-sm font-bold text-primary">
              جرّب مولّد الصور المجاني
            </Link>
          )}
        </>
      )}
    </section>
  );
}
