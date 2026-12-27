import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Anonymous image route: database and storage RLS recheck visibility for each
// request. No service-role key and no long-lived signed URL are used here.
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
            .select("asset_path")
            .eq("template_id", params.templateId)
            .maybeSingle();
          if (error || !row)
            return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
          const { data: image, error: imageError } = await client.storage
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
