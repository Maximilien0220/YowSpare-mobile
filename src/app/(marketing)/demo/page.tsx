"use client";

import Link from "next/link";

import { useT } from "@/components/i18n/useT";
import { Reveal3D } from "@/components/landing/LandingMotion";
import MarketingSection, {
  MarketingCard,
  MarketingCtaPanel,
  MarketingHeading,
  marketingPrimaryButton,
  marketingSecondaryButton,
} from "@/components/marketing/MarketingSection";
import { withAppBasePath } from "@/lib/basePath";

const configuredVideoSource =
  process.env.NEXT_PUBLIC_YOWSPARE_DEMO_VIDEO_URL?.trim() ||
  "/videos/yowspare-demo.webm";

const videoSource = /^https?:\/\//i.test(configuredVideoSource)
  ? configuredVideoSource
  : withAppBasePath(configuredVideoSource);

const copy = {
  en: {
    title: "Discover YowSpare",
    subtitle: "See how a stock record stays connected from request to exact location.",
    videoLabel: "YowSpare video demonstration",
    coverTitle: "What YowSpare covers",
    coverSubtitle: "One workspace for the full stock lifecycle.",
    areas: [
      { title: "Product catalog", body: "Products, categories, images, units, costs, and minimum or maximum thresholds." },
      { title: "Requests and approvals", body: "Teams raise needs and managers approve them under their roles and permissions." },
      { title: "Procurement and receipts", body: "Supplier quotations, purchase orders, and receipts that post accepted goods to stock." },
      { title: "Warehouse locations", body: "Racks and bins that show exactly where each quantity sits." },
    ],
    ctaTitle: "Ready to try it with your own stock?",
    ctaBody: "Create an account to start, or talk to the team about your organization and deployment.",
    ctaPrimary: "Start with YowSpare",
    ctaSecondary: "Book a product tour",
  },
  fr: {
    title: "Découvrir YowSpare",
    subtitle: "Voyez comment une fiche de stock reste reliée, de la demande à l'emplacement exact.",
    videoLabel: "Démonstration vidéo de YowSpare",
    coverTitle: "Ce que couvre YowSpare",
    coverSubtitle: "Un espace unique pour tout le cycle du stock.",
    areas: [
      { title: "Catalogue produits", body: "Produits, catégories, images, unités, coûts et seuils minimum ou maximum." },
      { title: "Demandes et approbations", body: "Les équipes expriment leurs besoins et les responsables approuvent selon leurs rôles." },
      { title: "Achats et réceptions", body: "Devis fournisseurs, bons de commande et réceptions qui alimentent le stock." },
      { title: "Emplacements d'entrepôt", body: "Racks et casiers qui indiquent exactement où se trouve chaque quantité." },
    ],
    ctaTitle: "Prêt à l'essayer avec votre propre stock ?",
    ctaBody: "Créez un compte pour commencer, ou échangez avec l'équipe sur votre organisation et votre déploiement.",
    ctaPrimary: "Commencer avec YowSpare",
    ctaSecondary: "Réserver une visite",
  },
};

export default function DemoPage() {
  const { lang } = useT();
  const content = copy[lang === "fr" ? "fr" : "en"];

  return (
    <div className="w-full bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <section
        id="yowspare-demo"
        className="relative isolate scroll-mt-24 overflow-hidden border-b border-slate-200 bg-[#f6f9fc] dark:border-slate-800 dark:bg-slate-950"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-16rem] h-[36rem] w-[40rem] -translate-x-1/2 rounded-full bg-blue-200/60 blur-[120px] dark:bg-blue-600/25" />
          <div className="landing-grid-floor" />
        </div>
        <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-20">
          <div className="landing-intro mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">{content.title}</h1>
            <p className="mt-4 text-lg font-semibold leading-snug text-blue-700 sm:text-xl dark:text-blue-400">{content.subtitle}</p>
          </div>
          <Reveal3D className="mx-auto mt-12 max-w-6xl">
            <video
              className="aspect-video w-full rounded-2xl border border-slate-200 bg-slate-950 object-contain shadow-[0_40px_100px_-30px_rgba(37,99,235,0.45)] dark:border-slate-800"
              controls
              playsInline
              preload="metadata"
              aria-label={content.videoLabel}
            >
              <source src={videoSource} type="video/webm" />
            </video>
          </Reveal3D>
        </div>
      </section>

      <MarketingSection>
        <Reveal3D>
          <MarketingHeading title={content.coverTitle} subtitle={content.coverSubtitle} />
        </Reveal3D>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {content.areas.map((area, index) => (
            <MarketingCard
              key={area.title}
              index={String(index + 1).padStart(2, "0")}
              title={area.title}
              delay={index * 70}
            >
              <p>{area.body}</p>
            </MarketingCard>
          ))}
        </div>
      </MarketingSection>

      <MarketingCtaPanel
        title={content.ctaTitle}
        body={<p>{content.ctaBody}</p>}
        actions={
          <>
            <Link href="/register" className={marketingPrimaryButton}>
              {content.ctaPrimary}
            </Link>
            <Link href="/contact" className={marketingSecondaryButton}>
              {content.ctaSecondary}
            </Link>
          </>
        }
      />
    </div>
  );
}
