import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Download,
  EyeOff,
  LogOut,
  Settings2,
  Sparkles,
  Trash2,
  X,
  Search,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { supabase } from "@/integrations/supabase/client";
import { getMyAdminStatus } from "@/lib/admin.functions";
import { saveMyPhoto } from "@/lib/my-photos";

const SITE = "https://alkhaleej-connect-hub.lovable.app";

export const Route = createFileRoute("/designs")({
  head: () => ({
    meta: [
      { title: "قوالب تهاني جاهزة باسمك — الخليج تيليكوم" },
      {
        name: "description",
        content:
          "تصاميم دعائية حصرية بهوية الخليج تيليكوم — أضف اسمك ورقم جوالك وحمّل البطاقة فوراً مجاناً.",
      },
      { property: "og:title", content: "قوالب تهاني جاهزة باسمك — الخليج تيليكوم" },
      {
        property: "og:description",
        content: "مكتبة قوالب تهاني للمناسبات — خصّصها باسمك وحمّلها بضغطة.",
      },
      { property: "og:url", content: `${SITE}/designs` },
      { property: "og:image", content: `${SITE}/favicon.png` },
      { name: "twitter:image", content: `${SITE}/favicon.png` },
    ],
    links: [{ rel: "canonical", href: `${SITE}/designs` }],
  }),
  component: DesignsPage,
});

type FieldDef = {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "tel" | "textarea";
  dir?: "rtl" | "ltr";
  maxLength?: number;
  required?: boolean;
};

type FieldLayout = {
  x: number; // center x in %
  y: number; // center y in %
  size: number; // font size in % of image height
  color: string;
  dir: "rtl" | "ltr";
  weight?: number; // css font weight (default 800)
  mono?: boolean; // monospace font (good for phone numbers)
  maxWidth?: number; // max text width in % of image width
};

type PhotoSlot = {
  x: number; // left %
  y: number; // top %
  w: number; // width %
  h: number; // height %
  shape?: "arch" | "hex";
};

type Template = {
  id: string;
  title: string;
  occasion: string;
  src: string;
  category: string;
  asset_path: string;
  fields: FieldDef[];
  defaults: Record<string, string>;
  layout: Record<string, FieldLayout>;
  photoSlot?: PhotoSlot;
};

const ALL_CATEGORY = "كل التصاميم";

function useSession() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const queryClient = useQueryClient();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setUserId(session?.user.id ?? null);
      queryClient.invalidateQueries({ queryKey: ["admin-status"] });
    });
    return () => sub.subscription.unsubscribe();
  }, [queryClient]);
  return userId;
}

type TemplateMeta = { hidden: boolean; sort_order: number; is_public: boolean };

function DesignsPage() {
  const [openId, setOpenId] = useState<string | null>(null);
  const userId = useSession();
  const queryClient = useQueryClient();
  const { data: adminData } = useQuery({
    queryKey: ["admin-status", userId],
    queryFn: () => getMyAdminStatus(),
    enabled: !!userId,
    staleTime: 0,
  });
  const adminMode = Boolean(userId && adminData?.isAdmin);
  const catalogKey = ["design-catalog", userId, adminMode];
  const {
    data: catalog,
    isPending: catalogLoading,
    isError: catalogError,
  } = useQuery({
    queryKey: catalogKey,
    enabled: userId !== undefined,
    queryFn: async () => {
      const [designs, layouts] = await Promise.all([
        supabase
          .from("design_catalog")
          .select("template_id,asset_path,default_sort,definition")
          .order("default_sort"),
        supabase.from("template_layouts").select("template_id,hidden,sort_order,is_public"),
      ]);
      if (designs.error || layouts.error) throw new Error("تعذّر تحميل معرض التصاميم");
      const map = new Map((layouts.data ?? []).map((l) => [l.template_id, l]));
      return (designs.data ?? []).flatMap((d) => {
        const l = map.get(d.template_id);
        if (!l || (!adminMode && (l.hidden || !l.is_public))) return [];
        const def = d.definition as unknown as Omit<Template, "id" | "src" | "asset_path">;
        const tpl: Template = {
          ...def,
          id: d.template_id,
          asset_path: d.asset_path,
          src: `/api/design-image/${encodeURIComponent(d.template_id)}`,
        };
        return [
          {
            tpl,
            hidden: l.hidden || !l.is_public,
            order: l.sort_order ?? d.default_sort,
            fallback: d.default_sort,
            meta: { hidden: l.hidden, sort_order: l.sort_order, is_public: l.is_public },
          },
        ];
      });
    },
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
  });
  // Only authenticated administrators receive private blobs. Revoke them on
  // logout, catalog changes or unmount; public images use the anonymous route.
  const [privateImages, setPrivateImages] = useState<Record<string, string>>({});
  useEffect(() => {
    setPrivateImages({});
    if (!adminMode || !catalog) return;
    let cancelled = false;
    const urls: string[] = [];
    const hidden = catalog.filter((x) => x.hidden);
    Promise.all(
      hidden.map(async ({ tpl }) => {
        const { data } = await supabase.storage
          .from("design-templates-private")
          .download(tpl.asset_path);
        if (!data || cancelled) return null;
        const blobUrl = URL.createObjectURL(data);
        urls.push(blobUrl);
        return [tpl.id, blobUrl] as const;
      }),
    ).then((values) => {
      if (!cancelled) setPrivateImages(Object.fromEntries(values.filter((v) => v !== null)));
    });
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [adminMode, catalog]);
  const orderedTemplates = useMemo(
    () =>
      (catalog ?? [])
        .filter((x) => adminMode || !x.hidden)
        .map((x) => ({
          ...x,
          tpl: { ...x.tpl, src: x.hidden ? (privateImages[x.tpl.id] ?? "") : x.tpl.src },
        }))
        .sort((a, b) => a.order - b.order || a.fallback - b.fallback),
    [catalog, adminMode, privateImages],
  );
  const visibleTemplates = orderedTemplates;
  const meta = Object.fromEntries(orderedTemplates.map((x) => [x.tpl.id, x.meta]));
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORY);
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of visibleTemplates) {
      const c = item.tpl.category;
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return [
      { name: ALL_CATEGORY, count: visibleTemplates.length },
      ...Array.from(counts, ([name, count]) => ({ name, count })),
    ];
  }, [visibleTemplates]);

  const shownTemplates = useMemo(
    () =>
      visibleTemplates.filter(
        (t) =>
          (activeCategory === ALL_CATEGORY || t.tpl.category === activeCategory) &&
          (adminMode ||
            !query.trim() ||
            `${t.tpl.title} ${t.tpl.occasion} ${t.tpl.category}`
              .toLocaleLowerCase()
              .includes(query.trim().toLocaleLowerCase())),
      ),
    [visibleTemplates, activeCategory, query, adminMode],
  );

  const activeTpl = visibleTemplates.find((t) => t.tpl.id === openId && t.tpl.src)?.tpl ?? null;

  const persistMeta = async (templateId: string, patch: Partial<TemplateMeta>) => {
    if (!adminMode || !meta[templateId]) return;
    const { error } = await supabase
      .from("template_layouts")
      .update(patch)
      .eq("template_id", templateId);
    if (error) {
      alert("تعذّر حفظ التعديل. يرجى المحاولة لاحقًا.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["design-catalog"] });
  };

  const toggleHidden = async (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentlyHidden = Boolean(meta[templateId]?.hidden || !meta[templateId]?.is_public);
    if (
      !currentlyHidden &&
      !window.confirm("هل تريد جعل هذا القالب خاصًا بالمسؤول؟ لن يستطيع الزوار الوصول إليه.")
    )
      return;
    await persistMeta(templateId, { hidden: !currentlyHidden, is_public: currentlyHidden });
  };

  const move = async (templateId: string, direction: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    // move relative to the currently shown (filtered) list
    const shownIndex = shownTemplates.findIndex((t) => t.tpl.id === templateId);
    const neighbor = shownTemplates[shownIndex + direction];
    if (!neighbor) return;
    const i = orderedTemplates.findIndex((t) => t.tpl.id === templateId);
    const j = orderedTemplates.findIndex((t) => t.tpl.id === neighbor.tpl.id);
    if (i < 0 || j < 0) return;
    const newList = [...orderedTemplates];
    newList[i] = orderedTemplates[j];
    newList[j] = orderedTemplates[i];
    const updates: Promise<unknown>[] = [];
    newList.forEach((item, idx) => {
      const newOrder = (idx + 1) * 10;
      if ((meta[item.tpl.id]?.sort_order ?? -1) !== newOrder) {
        updates.push(persistMeta(item.tpl.id, { sort_order: newOrder }));
      }
    });
    await Promise.all(updates);
  };

  const signOut = async () => {
    setOpenId(null);
    await supabase.auth.signOut();
    queryClient.removeQueries({ queryKey: ["design-catalog"] });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {adminMode && (
        <div className="bg-primary/10 px-4 py-2 text-center text-xs font-bold text-primary">
          وضع المسؤول مفعّل — يمكنك حذف القوالب وإعادة ترتيبها.
        </div>
      )}
      <SiteHeader
        cta={
          userId ? (
            <button
              type="button"
              onClick={signOut}
              className="premium-btn premium-btn-outline"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          ) : (
            <Link
              to="/auth"
              search={{ next: "" }}
              className="premium-btn premium-btn-outline"
              aria-label="دخول المسؤول"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">دخول المسؤول</span>
            </Link>
          )
        }
      />

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="premium-page-banner">
          <span className="premium-eyebrow">
            <Sparkles className="h-4 w-4" /> استوديو الخليج تيليكوم
          </span>
          <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">
            مناسباتك تستحق <span className="premium-gold">تصميماً خاصاً.</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-loose text-white/75 sm:text-base">
            اختر قالبك المفضل، أضف بياناته وحمّل بطاقتك فوراً.
          </p>
        </div>
        {!adminMode && (
          <label className="premium-search mt-7">
            <Search className="h-5 w-5 shrink-0 text-primary" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن مناسبة أو تصميم..."
              aria-label="البحث في التصاميم"
              type="search"
            />
          </label>
        )}

        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {categories.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setActiveCategory(c.name)}
              aria-pressed={activeCategory === c.name}
              className={`rounded-full border-2 px-4 py-2 text-xs font-extrabold transition-all ${
                activeCategory === c.name
                  ? "border-primary bg-primary text-primary-foreground shadow-md"
                  : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
              }`}
            >
              {c.name}
              <span className="mr-1.5 opacity-70">({c.count})</span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-sm font-semibold text-muted-foreground" aria-live="polite">
          {shownTemplates.length} تصميم
        </p>
        {catalogLoading && (
          <p className="mt-6 text-center text-muted-foreground">جاري تحميل التصاميم…</p>
        )}
        {catalogError && (
          <p role="alert" className="mt-6 text-center text-destructive">
            تعذّر تحميل التصاميم. يرجى تحديث الصفحة.
          </p>
        )}
        {!catalogLoading && !catalogError && shownTemplates.length === 0 && (
          <div className="premium-empty mt-6">
            لا توجد تصاميم مطابقة.{" "}
            <button
              className="font-bold text-primary underline"
              onClick={() => {
                setQuery("");
                setActiveCategory(ALL_CATEGORY);
              }}
            >
              عرض الكل
            </button>
          </div>
        )}
        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shownTemplates.map((item, idx) => {
            const tpl = item.tpl;
            const isHidden = item.hidden;
            return (
              <article
                key={tpl.id}
                onClick={() => setOpenId(tpl.id)}
                className={`premium-design-card group relative cursor-pointer overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-[var(--shadow-elevated)] ${isHidden ? "opacity-50" : ""}`}
              >
                {adminMode && (
                  <div
                    className="absolute right-2 top-2 z-10 flex flex-col gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={(e) => move(tpl.id, -1, e)}
                      title="نقل للأعلى"
                      className="grid h-8 w-8 place-items-center rounded-full bg-background/90 text-foreground shadow-md ring-1 ring-border transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-40"
                      disabled={idx === 0}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => move(tpl.id, 1, e)}
                      title="نقل للأسفل"
                      className="grid h-8 w-8 place-items-center rounded-full bg-background/90 text-foreground shadow-md ring-1 ring-border transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-40"
                      disabled={idx === shownTemplates.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => toggleHidden(tpl.id, e)}
                      title={isHidden ? "إظهار للزوار" : "جعل القالب خاصًا"}
                      className={`grid h-8 w-8 place-items-center rounded-full shadow-md ring-1 transition-colors ${isHidden ? "bg-background/90 text-primary ring-primary hover:bg-primary hover:text-primary-foreground" : "bg-destructive text-destructive-foreground ring-destructive hover:bg-destructive/90"}`}
                    >
                      {isHidden ? <EyeOff className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                )}
                <div className="premium-design-image relative w-full overflow-hidden">
                  {tpl.src ? (
                    <img
                      src={tpl.src}
                      alt={tpl.title}
                      className="block h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  ) : (
                    <p className="p-8 text-center text-muted-foreground">
                      جاري تحميل القالب الخاص…
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-foreground">
                      {tpl.title}
                      {adminMode && isHidden && (
                        <span className="mr-2 text-[10px] font-bold text-destructive">(مخفي)</span>
                      )}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">{tpl.occasion}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!tpl.src}
                    aria-label={`تخصيص ${tpl.title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setOpenId(tpl.id);
                    }}
                    className="premium-btn premium-btn-primary shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    تخصيص
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </main>

      <SiteFooter />
      {activeTpl && (
        <TemplateModal tpl={activeTpl} adminMode={adminMode} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}

function TemplateModal({
  tpl,
  adminMode,
  onClose,
}: {
  tpl: Template;
  adminMode: boolean;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(tpl.fields.map((f) => [f.key, ""])),
  );
  const [layout, setLayout] = useState<Record<string, FieldLayout>>(() => {
    const cloned = JSON.parse(JSON.stringify(tpl.layout)) as Record<string, FieldLayout>;
    // Auto-unify phone color with name color across all templates
    if (cloned.phone && cloned.name) cloned.phone.color = cloned.name.color;
    return cloned;
  });
  const [saving, setSaving] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(true);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const photoImgRef = useRef<HTMLImageElement | null>(null);

  const onPickPhoto = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      const im = new Image();
      im.onload = () => {
        photoImgRef.current = im;
        setPhotoUrl(url);
      };
      im.src = url;
    };
    reader.readAsDataURL(file);
  };

  // Load cloud-saved layout (shared across all visitors)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("template_layouts")
        .select("layout")
        .eq("template_id", tpl.id)
        .maybeSingle();
      if (cancelled || !data?.layout) return;
      const cloud = data.layout as Record<string, FieldLayout>;
      setLayout((prev) => ({ ...prev, ...cloud }));
    })();
    return () => {
      cancelled = true;
    };
  }, [tpl.id]);

  const saveLayout = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("template_layouts")
        .upsert({ template_id: tpl.id, layout: layout as never }, { onConflict: "template_id" });
      if (error) throw error;
      setShowAdvanced(false);
      alert("تم حفظ الإحداثيات لجميع الزوار.");
    } catch (e) {
      alert("تعذّر الحفظ: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const v = useMemo(() => {
    const out: Record<string, string> = {};
    for (const f of tpl.fields) {
      const raw = (values[f.key] ?? "").trim();
      out[f.key] = raw || tpl.defaults[f.key] || "";
    }
    return out;
  }, [values, tpl]);

  const setField = (k: string, val: string) => setValues((p) => ({ ...p, [k]: val }));
  const updateLayout = (key: string, patch: Partial<FieldLayout>) =>
    setLayout((p) => ({ ...p, [key]: { ...p[key], ...patch } }));
  const resetLayout = () =>
    setLayout(JSON.parse(JSON.stringify(tpl.layout)) as Record<string, FieldLayout>);

  const download = async () => {
    const img = imgRef.current;
    if (!img) return;
    try {
      await img.decode();
    } catch {
      alert("تعذّر تحميل صورة القالب؛ قد يكون القالب خاصًا أو غير متاح.");
      return;
    }
    if (!img.naturalWidth || !img.naturalHeight) return;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, w, h);

    // دمج صورة العميل داخل إطار القالب
    const slot = tpl.photoSlot;
    const photo = photoImgRef.current;
    if (slot && photo) {
      const sx = (slot.x / 100) * w;
      const sy = (slot.y / 100) * h;
      const sw = (slot.w / 100) * w;
      const sh = (slot.h / 100) * h;
      ctx.save();
      ctx.beginPath();
      if (slot.shape === "hex") {
        ctx.moveTo(sx + sw / 2, sy);
        ctx.lineTo(sx + sw, sy + sh * 0.2);
        ctx.lineTo(sx + sw, sy + sh * 0.875);
        ctx.lineTo(sx + sw / 2, sy + sh);
        ctx.lineTo(sx, sy + sh * 0.875);
        ctx.lineTo(sx, sy + sh * 0.2);
      } else {
        const archH = sw * 0.3;
        ctx.moveTo(sx, sy + sh);
        ctx.lineTo(sx, sy + archH);
        ctx.quadraticCurveTo(sx + sw * 0.1, sy + archH * 0.18, sx + sw / 2, sy);
        ctx.quadraticCurveTo(sx + sw * 0.9, sy + archH * 0.18, sx + sw, sy + archH);
        ctx.lineTo(sx + sw, sy + sh);
      }
      ctx.closePath();
      ctx.clip();
      // cover fit
      const scale = Math.max(sw / photo.naturalWidth, sh / photo.naturalHeight);
      const pw = photo.naturalWidth * scale;
      const ph = photo.naturalHeight * scale;
      ctx.drawImage(photo, sx + (sw - pw) / 2, sy + (sh - ph) / 2, pw, ph);
      ctx.restore();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;

    for (const f of tpl.fields) {
      const L = layout[f.key];
      if (!L) continue;
      const text = v[f.key];
      if (!text) continue;
      ctx.direction = L.dir;
      ctx.fillStyle = L.color;
      const family = L.mono
        ? "ui-monospace, Menlo, monospace"
        : "Tajawal, Cairo, system-ui, sans-serif";
      ctx.font = `${L.weight ?? 800} ${Math.round((L.size / 100) * h)}px ${family}`;
      const maxW = ((L.maxWidth ?? 50) / 100) * w;
      ctx.fillText(text, (L.x / 100) * w, (L.y / 100) * h, maxW);
    }

    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `khalij-${tpl.id}-${v.name || "design"}.png`;
    a.click();

    saveMyPhoto({
      templateId: tpl.id,
      title: tpl.title,
      occasion: tpl.occasion,
      name: v.name || "",
      dataUrl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 backdrop-blur-sm p-3 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative grid w-full max-w-5xl grid-cols-1 rounded-3xl border border-border bg-card shadow-2xl lg:max-h-[92vh] lg:grid-cols-2 lg:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <button
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute left-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-background/80 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Preview */}
        <div className="relative bg-background/40 p-5 sm:p-6 lg:overflow-y-auto">
          <p className="mb-3 text-right text-xs font-bold text-muted-foreground">معاينة مباشرة</p>
          <div
            className="relative overflow-hidden rounded-2xl"
            style={{ containerType: "inline-size" }}
          >
            <img
              ref={imgRef}
              src={tpl.src}
              alt={tpl.title}
              crossOrigin="anonymous"
              className="block h-auto w-full"
            />
            {tpl.photoSlot && photoUrl && (
              <img
                src={photoUrl}
                alt="صورة العميل"
                className="pointer-events-none absolute object-cover"
                style={{
                  left: `${tpl.photoSlot.x}%`,
                  top: `${tpl.photoSlot.y}%`,
                  width: `${tpl.photoSlot.w}%`,
                  height: `${tpl.photoSlot.h}%`,
                  ...(tpl.photoSlot.shape === "hex"
                    ? {
                        clipPath:
                          "polygon(50% 0%, 100% 20%, 100% 87.5%, 50% 100%, 0% 87.5%, 0% 20%)",
                      }
                    : { borderRadius: "50% 50% 2% 2% / 30% 30% 1% 1%" }),
                }}
              />
            )}
            {tpl.fields.map((f) => {
              const L = layout[f.key];
              if (!L) return null;
              const text = v[f.key];
              if (!text) return null;
              // size is % of image height; cqw is % of container width.
              // assume natural aspect ratio of image; approximate using img if available.
              const ar =
                (imgRef.current?.naturalHeight ?? 1365) / (imgRef.current?.naturalWidth ?? 1024);
              const cqw = L.size * ar;
              const maxW = L.maxWidth ?? 50;
              return (
                <div
                  key={f.key}
                  className="pointer-events-none absolute flex items-center justify-center text-center"
                  style={{
                    top: `${L.y}%`,
                    left: `${L.x - maxW / 2}%`,
                    width: `${maxW}%`,
                    transform: "translateY(-50%)",
                  }}
                >
                  <div
                    className="w-full truncate leading-tight"
                    style={{
                      fontSize: `${cqw}cqw`,
                      color: L.color,
                      fontWeight: L.weight ?? 800,
                      fontFamily: L.mono
                        ? "ui-monospace, Menlo, monospace"
                        : "Tajawal, Cairo, system-ui, sans-serif",
                      textShadow: "0 2px 6px rgba(0,0,0,0.5)",
                    }}
                    dir={L.dir}
                  >
                    {text}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form */}
        <div className="flex flex-col p-5 sm:p-7 lg:max-h-[92vh] lg:overflow-y-auto">
          <div className="mb-5 text-right">
            <h2 className="text-xl font-black text-primary">{tpl.title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {tpl.occasion} — أدخل البيانات الخاصة بهذا التصميم
            </p>
          </div>

          {tpl.photoSlot && (
            <div className="mb-4 rounded-xl border-2 border-dashed border-primary/50 bg-primary/5 p-4 text-right">
              <span className="mb-2 block text-sm font-bold text-foreground">
                أرفق صورتك <span className="text-primary">*</span>
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onPickPhoto(e.target.files?.[0])}
                className="block w-full cursor-pointer rounded-lg border border-border bg-background p-2 text-xs font-bold text-foreground file:ml-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-xs file:font-bold file:text-primary-foreground"
              />
              <p className="mt-2 text-[11px] text-muted-foreground">
                سيتم دمج الصورة تلقائياً داخل الإطار في مكان «أضف الصورة هنا».
              </p>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoUrl(null);
                    photoImgRef.current = null;
                  }}
                  className="mt-2 rounded-lg border border-border px-3 py-1.5 text-[11px] font-bold text-muted-foreground hover:text-destructive"
                >
                  إزالة الصورة
                </button>
              )}
            </div>
          )}

          <div className="space-y-4">
            {tpl.fields.map((f) => (
              <label key={f.key} className="block">
                <span className="mb-1.5 block text-right text-sm font-bold text-foreground">
                  {f.label}
                  {f.required && <span className="mr-1 text-primary">*</span>}
                </span>
                {f.type === "textarea" ? (
                  <textarea
                    value={values[f.key] ?? ""}
                    onChange={(e) => setField(f.key, e.target.value)}
                    maxLength={f.maxLength}
                    placeholder={f.placeholder}
                    dir={f.dir}
                    rows={3}
                    className="block w-full resize-none rounded-xl border-2 border-border bg-background px-4 py-3 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                ) : (
                  <input
                    type={f.type === "tel" ? "tel" : "text"}
                    value={values[f.key] ?? ""}
                    onChange={(e) => setField(f.key, e.target.value)}
                    maxLength={f.maxLength}
                    placeholder={f.placeholder}
                    dir={f.dir}
                    className={`block w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 ${f.dir === "ltr" ? "text-left" : "text-right"}`}
                  />
                )}
              </label>
            ))}
          </div>

          {/* Advanced layout controls — admin only */}
          {adminMode && (
            <div className="mt-5 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-3">
              <button
                type="button"
                onClick={() => setShowAdvanced((s) => !s)}
                className="flex w-full items-center justify-between gap-2 text-right text-sm font-bold text-primary"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings2 className="h-4 w-4" />
                  أدوات المسؤول — ضبط مكان النص وحجمه
                </span>
                <span className="text-xs text-muted-foreground">
                  {showAdvanced ? "إخفاء" : "إظهار"}
                </span>
              </button>

              {showAdvanced && (
                <div className="mt-3 space-y-4">
                  {tpl.fields.map((f) => {
                    const L = layout[f.key];
                    if (!L) return null;
                    return (
                      <div key={f.key} className="rounded-lg bg-background/60 p-3">
                        <div className="mb-2 text-right text-xs font-bold text-foreground">
                          {f.label}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <NumberControl
                            label="أفقي %"
                            value={L.x}
                            min={0}
                            max={100}
                            step={0.5}
                            onChange={(x) => updateLayout(f.key, { x })}
                          />
                          <NumberControl
                            label="رأسي %"
                            value={L.y}
                            min={0}
                            max={100}
                            step={0.5}
                            onChange={(y) => updateLayout(f.key, { y })}
                          />
                          <NumberControl
                            label="الحجم"
                            value={L.size}
                            min={1}
                            max={15}
                            step={0.1}
                            onChange={(size) => updateLayout(f.key, { size })}
                          />
                        </div>
                        <div className="mt-2 text-left text-[10px] text-muted-foreground" dir="ltr">
                          x:{L.x} y:{L.y} size:{L.size}
                        </div>
                      </div>
                    );
                  })}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={resetLayout}
                      className="rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-bold text-foreground hover:bg-primary/10 hover:text-primary"
                    >
                      إعادة تعيين
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveLayout()}
                      disabled={saving}
                      className="rounded-lg bg-primary px-3 py-2 text-xs font-black text-primary-foreground shadow hover:bg-primary-glow disabled:opacity-60"
                    >
                      {saving ? "جاري الحفظ..." : "حفظ للزوار (سحابي)"}
                    </button>
                  </div>
                  <p className="text-right text-[10px] text-muted-foreground">
                    سيتم حفظ الإحداثيات في السحابة وتطبيقها لجميع زوار الموقع.
                  </p>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => void download()}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-black text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] hover:bg-primary-glow"
          >
            <Download className="h-4 w-4" />
            تحميل التصميم
          </button>
        </div>
      </div>
    </div>
  );
}

function NumberControl({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-right text-[10px] font-bold text-muted-foreground">
        {label}
      </span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          if (!Number.isNaN(n)) onChange(n);
        }}
        className="block w-full rounded-md border border-border bg-background px-2 py-1.5 text-center text-xs font-bold text-foreground outline-none focus:border-primary"
      />
    </label>
  );
}
