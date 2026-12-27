import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Anonymous image route: use an unprivileged database client to verify the
// requested design is published before reading its exact private object.
// The storage service key is server-only; no signed URLs are exposed.
export const Route = createFileRoute("/api/design-image/$templateId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[a-z0-9-]{1,80}$/.test(params.templateId))
          return new Response(null, { status: 404 });
        const url = process.env.SUPABASE_URL;
        const key = process.env.SUPABASE_PUBLISHABLE_KEY;
        if (!url || !key) return new Response(null, { status: 503 });
        try {
          const client = createClient<Database>(url, key, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: row, error } = await client
            .from("design_catalog")
            .select("asset_path,template_layouts!inner(hidden,is_public)")
            .eq("template_id", params.templateId)
            .eq("template_layouts.hidden", false)
            .eq("template_layouts.is_public", true)
            .maybeSingle();
          if (
            error ||
            !row ||
            row.template_layouts?.hidden !== false ||
            row.template_layouts?.is_public !== true
          )
            return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
          // Never use a caller-supplied path. The row above passed anonymous
          // RLS and the explicit published predicates.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: image, error: imageError } = await supabaseAdmin.storage
            .from("design-templates-private")
            .download(row.asset_path);
          if (imageError || !image)
            return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
          return new Response(image, {
            headers: {
              "Content-Type": image.type || "application/octet-stream",
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch {
          return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
        }
      },
    },
  },
});
