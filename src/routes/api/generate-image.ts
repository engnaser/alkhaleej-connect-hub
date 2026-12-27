import { createFileRoute } from "@tanstack/react-router";
import { checkPaidAiRequest } from "@/lib/paid-ai-access.server";

export const Route = createFileRoute("/api/generate-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await checkPaidAiRequest(request);
        if (denied) return denied;
        let prompt: unknown;
        try {
          prompt = (await request.json())?.prompt;
        } catch {
          return new Response("بيانات غير صالحة", { status: 400 });
        }
        if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 1200) {
          return new Response("prompt مطلوب", { status: 400 });
        }
        const key = process.env.LOVABLE_API_KEY;
        if (!key) {
          return new Response("LOVABLE_API_KEY غير مضبوط", { status: 500 });
        }

        const upstream = await fetch("https://ai.gateway.lovable.dev/v1/images/generations", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "openai/gpt-image-2",
            prompt,
            quality: "low",
            size: "1024x1024",
            n: 1,
            stream: true,
            partial_images: 1,
          }),
        });

        if (!upstream.ok || !upstream.body) {
          if (upstream.status === 429)
            return new Response("تم تجاوز حد الاستخدام. حاول لاحقاً.", {
              status: 429,
            });
          if (upstream.status === 402)
            return new Response("نفدت أرصدة الذكاء الاصطناعي. الرجاء إضافة رصيد.", { status: 402 });
          return new Response("فشل توليد الصورة", {
            status: upstream.status,
          });
        }

        return new Response(upstream.body, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
