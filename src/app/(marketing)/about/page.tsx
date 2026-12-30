"use client";

import Image from "next/image";
import Link from "next/link";

import MarketingBrowserFrame from "@/components/MarketingBrowserFrame";
import MarketingPageHero from "@/components/MarketingPageHero";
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
import { YOWSPARE_COMPANY_ADDRESS, YOWYOB_COMPANY_NAME, YOWYOB_WEBSITE_URL } from "@/lib/company";

type Language = "en" | "fr";

const copy = {
  en: {
    heroTitle: "Inventory should make every movement explainable.",
    heroBody:
      "An inventory platform that keeps products, movements, procurement, warehouses, and responsibilities connected, even when network conditions are inconsistent.",
    heroImageAlt: "YowSpare warehouse view",
    explore: "Explore the platform",
    contact: "Talk to the team",

    identityTitle: "Who we are",
    identitySubtitle: "Inventory clarity for organizations of every kind.",
    identityBody:
      "YowSpare is not limited to industrial maintenance or spare parts. It is designed for any organization that needs a reliable way to understand what it owns, where stock is located, how it moves, who authorized an operation, and what must happen next.",
    identityBodyTwo:
      "The product brings operational records into a shared organization context while preserving role-based permissions, agency and department structures, warehouse locations, approval paths, and the practical need to continue selected work when connectivity is limited.",
    glanceTitle: "At a glance",
    glance: [
      { label: "Company", value: "Part of the Yowyob ecosystem" },
      { label: "Project started", value: "2025" },
      { label: "Focus", value: "Inventory, procurement, and warehouse control" },
      { label: "Headquarters", value: "Yaoundé, Cameroon" },
    ],

    whyTitle: "Why YowSpare exists",
    whySubtitle: "Stock operations break down when information and responsibility drift apart.",
    problemTitle: "The problem",
    problemBody:
      "Organizations often distribute stock information across spreadsheets, paper records, isolated applications, personal messages, and local knowledge. The result is not only inaccurate quantities. Teams also lose the context behind receipts, requests, approvals, locations, supplier decisions, and accountability.",
    responseTitle: "Our response",
    responseBody:
      "YowSpare connects the stock lifecycle in one operational workspace. Administrators configure the organization and permissions while teams manage products, suppliers, requests, purchases, receipts, warehouse positions, movements, and reports.",

    principlesTitle: "Product principles",
    principlesSubtitle: "Built around operational truth.",
    principlesBody:
      "The platform is shaped by the conditions in which inventory work actually happens, not by an idealized back-office process.",
    principles: [
      {
        title: "One accountable record",
        body: "Quantities, locations, approvals, and movement history should tell one coherent operational story.",
      },
      {
        title: "Resilience without ambiguity",
        body: "Offline capability must preserve productivity while making synchronization state and conflict risk visible.",
      },
      {
        title: "Access follows responsibility",
        body: "Organization ownership, roles, read access, and write authority must correspond to real duties.",
      },
      {
        title: "Integration over isolation",
        body: "Inventory workflows should connect cleanly with shared identity, organization, file, and business services.",
      },
    ],

    modelTitle: "How the product is organized",
    modelSubtitle: "Three layers that stay aligned.",
    modelLayers: [
      {
        title: "Organization and control",
        body: "Owners configure the enterprise, agencies, departments, users, roles, permissions, and approval responsibilities.",
      },
      {
        title: "Stock and commercial workflows",
        body: "Teams connect products, suppliers, quotations, purchase orders, receipts, requests, warehouse positions, and movements.",
      },
      {
        title: "Operational access",
        body: "The platform presents the right context and supports selected offline work with explicit synchronization behavior.",
      },
    ],

    storyTitle: "Our story",
    storySubtitle: "From conception to product development.",
    timeline: [
      {
        year: "2025",
        phase: "Idea and conception",
        body: "Definition of the inventory-management problem, target users, functional scope, offline-first objective, organization model, and core workflow concepts.",
      },
      {
        year: "2026",
        phase: "Development",
        body: "Implementation of YowSpare, integration with the shared Yowyob services, and progressive validation of organization, stock, procurement, warehouse, and access-control workflows.",
      },
    ],

    founderTitle: "Leadership",
    founderName: "Prof. Thomas Djotio Ndie",
    founderRole: "Founder and Chief Executive Officer",
    founderBody:
      "Prof. Thomas Djotio Ndie is the founder and Chief Executive Officer of YowSpare, and the founder of Yowyob Inc. Ltd. He leads the strategic direction, product ambition, institutional positioning, and commitment to building rigorous technology for real organizational needs.",
    founderBodyTwo:
      "Under his leadership, YowSpare is being developed as a focused inventory platform with a clear standard: product claims, technical decisions, and commercial commitments must remain understandable, defensible, and aligned with the system that customers actually use.",
    founderCompanyLink: "Visit Yowyob Inc. Ltd",

    ctaTitle: "See YowSpare in action",
    ctaSubtitle: "Bring your inventory operations together.",
    ctaBody: "Explore the product experience or talk to the team about an organization, deployment, or partnership.",
    ctaPrimary: "Explore YowSpare",
    ctaSecondary: "Contact us",
  },
  fr: {
    heroTitle: "Chaque mouvement de stock doit pouvoir être expliqué.",
    heroBody:
      "Une plateforme de gestion de stock qui relie les produits, mouvements, achats, entrepôts et responsabilités, même lorsque la connexion réseau est instable.",
    heroImageAlt: "Vue entrepôt de YowSpare",
    explore: "Explorer la plateforme",
    contact: "Échanger avec l'équipe",

    identityTitle: "Qui sommes-nous",
    identitySubtitle: "Une vision claire du stock pour tout type d'organisation.",
    identityBody:
      "YowSpare ne se limite ni à la maintenance industrielle ni aux pièces détachées. La plateforme s'adresse à toute organisation qui doit savoir ce qu'elle possède, où se trouve son stock, comment il se déplace, qui a autorisé une opération et quelle est la prochaine action attendue.",
    identityBodyTwo:
      "Le produit rassemble les données opérationnelles dans un contexte d'organisation partagé, tout en respectant les permissions par rôle, les agences et départements, les positions d'entrepôt, les circuits d'approbation et la nécessité de poursuivre certaines opérations lorsque la connectivité est limitée.",
    glanceTitle: "En bref",
    glance: [
      { label: "Entreprise", value: "Membre de l'écosystème Yowyob" },
      { label: "Lancement du projet", value: "2025" },
      { label: "Domaine", value: "Stock, achats et contrôle d'entrepôt" },
      { label: "Siège", value: "Yaoundé, Cameroun" },
    ],

    whyTitle: "Pourquoi YowSpare existe",
    whySubtitle: "Les opérations de stock se dégradent lorsque l'information et la responsabilité se séparent.",
    problemTitle: "Le problème",
    problemBody:
      "Les organisations répartissent souvent leurs informations de stock entre des tableurs, documents papier, applications isolées, messages personnels et connaissances informelles. Le problème ne concerne pas uniquement les quantités. Les équipes perdent aussi le contexte des réceptions, demandes, approbations, emplacements, décisions fournisseur et responsabilités.",
    responseTitle: "Notre réponse",
    responseBody:
      "YowSpare relie le cycle de stock dans un espace opérationnel unique. Les administrateurs configurent l'organisation et les permissions tandis que les équipes gèrent les produits, fournisseurs, demandes, achats, réceptions, positions d'entrepôt, mouvements et rapports.",

    principlesTitle: "Principes produit",
    principlesSubtitle: "Construit autour de la vérité opérationnelle.",
    principlesBody:
      "La plateforme est façonnée par les conditions dans lesquelles le travail de stock se déroule réellement, et non par un processus administratif idéalisé.",
    principles: [
      {
        title: "Un enregistrement responsable",
        body: "Les quantités, emplacements, approbations et historiques de mouvement doivent raconter une histoire opérationnelle cohérente.",
      },
      {
        title: "Résilience sans ambiguïté",
        body: "Le mode hors ligne doit préserver la productivité tout en rendant visibles la synchronisation et les risques de conflit.",
      },
      {
        title: "L'accès suit la responsabilité",
        body: "La propriété de l'organisation, les rôles, la lecture et l'autorité d'écriture doivent correspondre aux fonctions réelles.",
      },
      {
        title: "Intégration plutôt qu'isolement",
        body: "Les workflows de stock doivent s'intégrer proprement aux services partagés d'identité, d'organisation, de fichiers et de gestion.",
      },
    ],

    modelTitle: "Organisation du produit",
    modelSubtitle: "Trois niveaux qui restent alignés.",
    modelLayers: [
      {
        title: "Organisation et contrôle",
        body: "Les propriétaires configurent l'entreprise, les agences, départements, utilisateurs, rôles, permissions et responsabilités d'approbation.",
      },
      {
        title: "Stock et workflows commerciaux",
        body: "Les équipes relient les produits, fournisseurs, devis, commandes, réceptions, demandes, positions d'entrepôt et mouvements.",
      },
      {
        title: "Accès opérationnel",
        body: "La plateforme présente le bon contexte et prend en charge certaines opérations hors ligne avec une synchronisation explicite.",
      },
    ],

    storyTitle: "Notre histoire",
    storySubtitle: "De la conception au développement du produit.",
    timeline: [
      {
        year: "2025",
        phase: "Idée et conception",
        body: "Définition du problème de gestion de stock, des utilisateurs cibles, du périmètre fonctionnel, de l'objectif offline-first, du modèle d'organisation et des principaux workflows.",
      },
      {
        year: "2026",
        phase: "Développement",
        body: "Implémentation de YowSpare, intégration avec les services partagés de Yowyob et validation progressive des workflows d'organisation, de stock, d'achat, d'entrepôt et de contrôle d'accès.",
      },
    ],

    founderTitle: "Direction",
    founderName: "Pr Thomas Djotio Ndie",
    founderRole: "Fondateur et Directeur Général (CEO)",
    founderBody:
      "Le Pr Thomas Djotio Ndie est le fondateur et Directeur Général de YowSpare, ainsi que le fondateur de Yowyob Inc. Ltd. Il conduit l'orientation stratégique, l'ambition produit, le positionnement institutionnel et l'engagement à construire une technologie rigoureuse au service de besoins organisationnels réels.",
    founderBodyTwo:
      "Sous sa direction, YowSpare est développé comme une plateforme de stock ciblée, avec une exigence claire : les promesses produit, décisions techniques et engagements commerciaux doivent rester compréhensibles, défendables et alignés sur le système réellement utilisé par les clients.",
    founderCompanyLink: "Découvrir Yowyob Inc. Ltd",

    ctaTitle: "Découvrez YowSpare en action",
    ctaSubtitle: "Réunissez vos opérations de stock.",
    ctaBody: "Explorez l'expérience produit ou échangez avec l'équipe à propos d'une organisation, d'un déploiement ou d'un partenariat.",
    ctaPrimary: "Explorer YowSpare",
    ctaSecondary: "Nous contacter",
  },
};

export default function AboutPage() {
  const { lang } = useT();
  const language: Language = lang === "fr" ? "fr" : "en";
  const content = copy[language];

  return (
    <div className="w-full bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <MarketingPageHero
        title={content.heroTitle}
        body={content.heroBody}
        actions={
          <>
            <Link href="/demo#yowspare-demo" className={marketingPrimaryButton}>
              {content.explore}
            </Link>
            <Link href="/contact" className={marketingSecondaryButton}>
              {content.contact}
            </Link>
          </>
        }
        visual={
          <Reveal3D className="mx-auto max-w-6xl">
            <MarketingBrowserFrame src="/images/marketing/warehouse.png" alt={content.heroImageAlt} priority />
          </Reveal3D>
        }
      />

      {/* Who we are */}
      <MarketingSection>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.9fr)] lg:items-start">
          <Reveal3D>
            <MarketingHeading
              title={content.identityTitle}
              subtitle={content.identitySubtitle}
              intro={
                <div className="space-y-4">
                  <p>{content.identityBody}</p>
                  <p>{content.identityBodyTwo}</p>
                </div>
              }
            />
          </Reveal3D>
          <Reveal3D delay={120} className="rounded-2xl border border-blue-100 bg-[#f6f9fc] p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{content.glanceTitle}</h3>
            <dl className="mt-4 divide-y divide-blue-100 dark:divide-slate-800">
              {content.glance.map((item) => (
                <div key={item.label} className="flex items-baseline justify-between gap-6 py-3">
                  <dt className="text-sm text-slate-500 dark:text-slate-400">{item.label}</dt>
                  <dd className="text-right text-sm font-semibold text-slate-950 dark:text-white">{item.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal3D>
        </div>
      </MarketingSection>

      {/* Why we exist */}
      <MarketingSection tone="tint" title={content.whyTitle} subtitle={content.whySubtitle}>
        <div className="grid gap-6 md:grid-cols-2">
          <MarketingCard title={content.problemTitle}>
            <p>{content.problemBody}</p>
          </MarketingCard>
          <MarketingCard title={content.responseTitle} delay={100}>
            <p>{content.responseBody}</p>
          </MarketingCard>
        </div>
      </MarketingSection>

      {/* Principles */}
      <MarketingSection
        title={content.principlesTitle}
        subtitle={content.principlesSubtitle}
        intro={<p>{content.principlesBody}</p>}
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {content.principles.map((principle, index) => (
            <MarketingCard
              key={principle.title}
              index={String(index + 1).padStart(2, "0")}
              title={principle.title}
              delay={index * 70}
            >
              <p>{principle.body}</p>
            </MarketingCard>
          ))}
        </div>
      </MarketingSection>

      {/* Operating model */}
      <MarketingSection tone="tint" title={content.modelTitle} subtitle={content.modelSubtitle}>
        <div className="grid gap-6 md:grid-cols-3">
          {content.modelLayers.map((layer, index) => (
            <MarketingCard
              key={layer.title}
              index={String(index + 1).padStart(2, "0")}
              title={layer.title}
              delay={index * 70}
            >
              <p>{layer.body}</p>
            </MarketingCard>
          ))}
        </div>
      </MarketingSection>

      {/* Story */}
      <MarketingSection title={content.storyTitle} subtitle={content.storySubtitle}>
        <ol className="relative grid gap-6 md:grid-cols-2">
          {content.timeline.map((item, index) => (
            <Reveal3D
              as="li"
              key={item.year}
              delay={index * 100}
              className="relative rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="inline-flex rounded-full bg-blue-600 px-3 py-1 text-sm font-bold text-white">{item.year}</span>
              <h3 className="mt-4 text-xl font-semibold text-slate-950 dark:text-white">{item.phase}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.body}</p>
            </Reveal3D>
          ))}
        </ol>
      </MarketingSection>

      {/* Leadership */}
      <MarketingSection tone="tint">
        <div className="grid gap-12 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-center">
          <Reveal3D className="relative mx-auto aspect-[4/5] w-full max-w-xs overflow-hidden rounded-2xl bg-white shadow-[0_24px_70px_rgba(15,23,42,0.16)] lg:mx-0 dark:bg-slate-950">
            <Image
              src={withAppBasePath("/djotio.jpeg")}
              alt={content.founderName}
              fill
              loading="eager"
              sizes="320px"
              className="object-cover object-center"
            />
          </Reveal3D>
          <Reveal3D delay={120}>
            <MarketingHeading
              title={content.founderTitle}
              subtitle={content.founderName}
              intro={
                <>
                  <p className="font-semibold text-slate-700 dark:text-slate-200">{content.founderRole}</p>
                  <div className="mt-4 space-y-4">
                    <p>{content.founderBody}</p>
                    <p>{content.founderBodyTwo}</p>
                  </div>
                </>
              }
            />
            <a href={YOWYOB_WEBSITE_URL} target="_blank" rel="noreferrer" className={`mt-7 ${marketingSecondaryButton}`}>
              {content.founderCompanyLink}
              <span aria-hidden="true" className="ml-2">&#8599;</span>
            </a>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              {YOWYOB_COMPANY_NAME} · {YOWSPARE_COMPANY_ADDRESS}
            </p>
          </Reveal3D>
        </div>
      </MarketingSection>

      <MarketingCtaPanel
        title={content.ctaTitle}
        subtitle={content.ctaSubtitle}
        body={<p>{content.ctaBody}</p>}
        actions={
          <>
            <Link href="/demo#yowspare-demo" className={marketingPrimaryButton}>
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
