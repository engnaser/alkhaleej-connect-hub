import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import {
  Sparkles,
  Palette,
  Download,
  User,
  Smartphone,
  Wifi,
  Coins,
  MessageCircle,
  ArrowLeft,
  CheckCircle2,
  LayoutDashboard,
} from "lucide-react";
import { useIsAdmin } from "@/hooks/use-is-admin";

import posterSabah from "@/assets/poster-sabah.jpg?format=webp&quality=72&as=src";
import posterMasaa from "@/assets/poster-masaa.jpg?format=webp&quality=72&as=src";
import posterJumaa from "@/assets/poster-jumaa.jpg?format=webp&quality=72&as=src";
import posterRamadan from "@/assets/poster-ramadan.jpg?format=webp&quality=72&as=src";
import posterEid from "@/assets/poster-eid.jpg?format=webp&quality=72&as=src";
import posterMawloud from "@/assets/poster-mawloud.png?format=webp&quality=78&as=src";

const SITE = "https://alkhaleej-connect-hub.lovable.app";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "الخليج تيليكوم — خدمات رقمية وتصاميم تهاني" },
      {
        name: "description",
        content:
          "منصة الخليج تيليكوم للخدمات الرقمية والاتصالات، وتصاميم تهاني قابلة للتخصيص مجاناً.",
      },
      {
        property: "og:title",
        content: "تصاميم تهاني باسمك — الخليج تيليكوم",
      },
      {
        property: "og:description",
        content: "قوالب جاهزة لكل مناسبة. أدخل بياناتك واحصل على تصميمك الخاص بضغطة زر.",
      },
      { property: "og:url", content: `${SITE}/` },
      { property: "og:image", content: `${SITE}${posterEid}` },
      { name: "twitter:image", content: `${SITE}${posterEid}` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/` },
      { rel: "preload", as: "image", href: posterEid, fetchPriority: "high" } as unknown as {
        rel: string;
        href: string;
      },
    ],
  }),
  component: HomePage,
});

const WHATSAPP = "967775608601";

const PREVIEW_POSTERS = [
  { src: posterSabah, title: "صباح الخير" },
  { src: posterMasaa, title: "مساء الخير" },
  { src: posterJumaa, title: "جمعة مباركة" },
  { src: posterRamadan, title: "رمضان كريم" },
  { src: posterEid, title: "عيد مبارك" },
  { src: posterMawloud, title: "مبارك المولود" },
];

const STEPS = [
  {
    n: 1,
    title: "اختر القالب",
    desc: "تصفّح قوالب التهاني والمناسبات الجاهزة واختر ما يناسبك.",
    icon: Palette,
  },
  {
    n: 2,
    title: "أدخل بياناتك",
    desc: "اكتب اسمك ورقم جوالك ليُضافا تلقائياً على التصميم.",
    icon: User,
  },
  {
    n: 3,
    title: "حمّل التصميم",
    desc: "احصل على صورتك بجودة عالية فوراً وشاركها مع أحبابك.",
    icon: Download,
  },
];

const QUICK_SERVICES = [
  {
    to: "/telecom-services" as const,
    title: "خدمات الاتصالات",
    desc: "أكواد وخدمات الشبكات وباقات الاتصال.",
    icon: Smartphone,
  },
  {
    to: "/adsl-inquiry" as const,
    title: "استعلام الإنترنت",
    desc: "الوصول إلى استعلام باقات الإنترنت الأرضي.",
    icon: Wifi,
  },
  {
    to: "/exchange-rates" as const,
    title: "أسعار العملات",
    desc: "متابعة أسعار الصرف في صنعاء وعدن.",
    icon: Coins,
  },
  {
    to: "/designs" as const,
    title: "تصاميم التهاني",
    desc: "بطاقات المناسبات باسمك وبلمستك الخاصة.",
    icon: Palette,
  },
];

function HomePage() {
  const { isAdmin } = useIsAdmin();
  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground premium-home">
      <SiteHeader
        cta={
          isAdmin ? (
            <Link to="/admin/analytics" className="premium-btn premium-btn-primary">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">لوحة التحكم</span>
            </Link>
          ) : (
            <Link to="/designs" className="premium-btn premium-btn-primary">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">ابدأ التصميم</span>
            </Link>
          )
        }
      />
      <main id="main-content">
        <section className="premium-hero">
          <div className="premium-hero-inner mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-18 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:py-20">
            <div className="relative z-10">
              <div className="premium-eyebrow">
                <span className="premium-dot" /> الخليج تيليكوم{" "}
                <span className="premium-eyebrow-line" /> خدمات رقمية وتصاميم
              </div>
              <h1 className="mt-7 text-balance text-5xl font-black leading-[1.28] sm:text-6xl lg:text-7xl">
                كل ما تحتاجه
                <br /> <span className="premium-gold">في مكان واحد.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-[1.95] text-white/75 sm:text-lg">
                خدمات الاتصالات، أدواتك اليومية وتصاميم تهاني تليق بمناسباتك. خصّص بطاقتك باسمك
                ورقمك وحمّلها، أو اكتشف خدمات الخليج تيليكوم.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/services" className="premium-btn premium-btn-gold">
                  استكشف الخدمات <ArrowLeft className="h-5 w-5" />
                </Link>
                <Link to="/designs" className="premium-btn premium-btn-hero-outline">
                  <Palette className="h-5 w-5" /> صمّم بطاقتك
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-white/75 sm:text-sm">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#d9ba78]" /> تصاميم مجانية
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#d9ba78]" /> تخصيص وتحميل مباشر
                </span>
              </div>
            </div>
            <div className="premium-art" aria-label="نماذج من بطاقات التهاني">
              <div className="premium-art-orbit" aria-hidden="true" />
              <div className="premium-art-small premium-art-back">
                <img src={posterJumaa} alt="جمعة مباركة" decoding="async" />
              </div>
              <div className="premium-art-main">
                <img
                  src={posterEid}
                  alt="تصميم عيد مبارك من الخليج تيليكوم"
                  fetchPriority="high"
                  decoding="async"
                />
              </div>
              <div className="premium-art-caption">
                <span className="premium-art-icon">
                  <Sparkles className="h-5 w-5" />
                </span>
                <span>
                  <strong>لمسة خاصة بك</strong>
                  <small>اختر القالب وأضف بياناتك</small>
                </span>
              </div>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-13 sm:px-8 sm:py-16">
          <div className="premium-section-heading">
            <div>
              <span className="premium-kicker">الوصول السريع</span>
              <h2>خدماتك، أسهل من أي وقت.</h2>
              <p>اختر ما تحتاجه وانتقل مباشرة إلى أداة الخدمة.</p>
            </div>
            <Link to="/services" className="premium-btn premium-btn-outline">
              جميع الخدمات <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_SERVICES.map(({ to, title, desc, icon: Icon }) => (
              <Link key={to} to={to} className="premium-feature-card group">
                <span className="premium-feature-icon">
                  <Icon className="h-6 w-6" />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
                <span className="premium-card-link">
                  افتح الخدمة <ArrowLeft className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section className="premium-section-soft border-y border-border">
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-18">
            <div className="premium-section-heading">
              <div>
                <span className="premium-kicker">استوديو التصاميم</span>
                <h2>لكل مناسبة، بطاقة بطابعك.</h2>
                <p>مجموعة من القوالب التي يمكنك تخصيصها وتحميلها فوراً.</p>
              </div>
              <Link to="/designs" className="premium-btn premium-btn-primary">
                عرض جميع القوالب <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-6">
              {PREVIEW_POSTERS.map((p) => (
                <Link to="/designs" key={p.title} className="premium-poster group">
                  <div className="premium-poster-image">
                    <img src={p.src} alt={p.title} loading="lazy" decoding="async" />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-3">
                    <span className="text-sm font-bold">{p.title}</span>
                    <ArrowLeft className="h-4 w-4 shrink-0 text-primary" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-18">
          <div className="premium-section-heading">
            <div>
              <span className="premium-kicker">بكل بساطة</span>
              <h2>تصميمك جاهز في ثلاث خطوات.</h2>
            </div>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="premium-feature-card">
                <div className="mb-5 flex items-center justify-between">
                  <span className="premium-feature-icon">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <span className="premium-step-number">0{s.n}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-8 sm:pb-20">
          <div className="premium-cta-panel flex flex-col gap-6 p-7 sm:p-10 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="text-xs font-bold text-[#e2c48a]">فريق الخليج تيليكوم</span>
              <h2 className="mt-3 text-3xl font-black text-white">نحن هنا لخدمتك.</h2>
              <p className="mt-3 max-w-lg text-sm leading-loose text-white/75">
                للاستفسارات أو طلب تصميم مخصص، تواصل معنا عبر واتساب.
              </p>
            </div>
            <a
              href={`https://wa.me/${WHATSAPP}`}
              target="_blank"
              rel="noreferrer"
              className="premium-btn premium-btn-gold"
            >
              <MessageCircle className="h-5 w-5" /> تواصل معنا
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
