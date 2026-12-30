"use client";

import Link from "next/link";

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

type Language = "en" | "fr";

const copy = {
  en: {
    heroLabel: "Pricing",
    heroTitle: "Pricing for operational inventory teams",
    heroBody:
      "Choose an entry point that reflects how your organization works today, then expand governance, locations, and service commitments as operations grow.",
    heroImageAlt: "A digitally coordinated warehouse operation",
    compareAction: "Compare plans",
    salesAction: "Discuss your deployment",
    commercialLabel: "Commercial model",
    commercialTitle: "A plan should match operational scope, not just headcount",
    commercialBody:
      "YowSpare combines a predictable organization subscription with included users, locations, products, and storage. Published USD prices provide a clear buying reference; the subscription confirmation or signed Order Form defines the final currency, taxes, allowances, and service commitments.",
    commercialFacts: [
      { label: "Reference currency", value: "USD, with checkout conversion when supported" },
      { label: "Professional billing", value: "$59 monthly or $588 billed annually" },
      { label: "Enterprise entry point", value: "From $299/month on an annual contract" },
    ],
    plansLabel: "Plans",
    plansTitle: "Start with the operating model you need",
    plansBody:
      "Start free, move to a published team price, or contract an enterprise rollout. Taxes are not included and any deployment-specific commitment is confirmed before paid activation.",
    recommended: "Recommended for teams",
    tiers: [
      {
        name: "Starter",
        eyebrow: "Entry access",
        price: "$0",
        period: "free, with no card required",
        description:
          "For an owner-led activity or a small organization establishing a controlled stock record.",
        fit: "Best fit: one accountable operator and a focused operating footprint.",
        features: [
          "1 organization owner and 1 warehouse",
          "Up to 500 products and 500 MB of files",
          "Product, category, supplier, receipt, and stock records",
          "Core warehouse movements and selected offline continuity",
          "Standard support intake",
        ],
        action: "Create an account",
        href: "/register",
        highlighted: false,
      },
      {
        name: "Professional",
        eyebrow: "Managed operations",
        price: "$49 / month",
        period: "billed annually at $588; or $59 month-to-month",
        description:
          "For organizations coordinating employees, permissions, approvals, procurement, and warehouse activity.",
        fit: "Best fit: a growing team that needs accountable read and write authority.",
        features: [
          "5 users, 3 agencies, and 5 warehouses included",
          "Up to 5,000 products and 10 GB of files",
          "Role-managed access, departments, and team workflows",
          "Requests, approvals, work orders, and procurement",
          "Receipts, traceability, reports, and PDF/CSV exports",
        ],
        action: "Request Professional activation",
        href: "/contact",
        highlighted: true,
      },
      {
        name: "Enterprise",
        eyebrow: "Contracted scope",
        price: "From $299 / month",
        period: "annual contract; implementation quoted separately",
        description:
          "For multi-site organizations that require a documented rollout, integration, security, or service scope.",
        fit: "Best fit: complex operating structures and contract-defined commitments.",
        features: [
          "Reference scope: 25 users and 10 operating sites",
          "Up to 50,000 products and 100 GB of files",
          "Multi-site configuration and rollout planning",
          "Deployment and security review",
          "Integrations, migration, support, and service targets defined in writing",
        ],
        action: "Contact the enterprise team",
        href: "/contact",
        highlighted: false,
      },
    ],
    addonsLabel: "Extensions and services",
    addonsTitle: "Expand Professional without changing the whole contract",
    addonsBody:
      "Add-ons are billed with the subscription. Onboarding and enterprise implementation are one-time services confirmed before work begins.",
    addons: [
      { price: "$7 / month", title: "Additional user", body: "One named organization user with role-based access." },
      { price: "$10 / month", title: "Additional warehouse", body: "One additional warehouse within the subscribed organization." },
      { price: "$5 / month", title: "Additional storage", body: "An additional 10 GB for product images and operational files." },
      { price: "$199 once", title: "Professional onboarding", body: "A guided setup session for structure, access, and initial workflows." },
      { price: "$1,500-$10,000", title: "Enterprise implementation", body: "Quoted migration, integration, training, and rollout work." },
    ],
    planNoticeTitle: "Before you select a paid plan",
    planNoticeBody:
      "The plan selector currently visible inside the application records account context; it does not complete checkout or payment by itself. Professional and Enterprise access is activated only after the quote or checkout process, subscription confirmation, or applicable Order Form succeeds.",
    compareLabel: "Plan comparison",
    compareTitle: "Compare by operating requirement",
    compareBody:
      "This comparison is a commercial guide, not a substitute for the final Order Form. Availability can also depend on permissions, connected services, device support, and deployment configuration.",
    compareHeaders: ["Requirement", "Starter", "Professional", "Enterprise"],
    comparison: [
      {
        requirement: "Primary operating model",
        freelance: "One owner-led activity",
        professional: "Managed organization",
        enterprise: "Complex or multi-site organization",
      },
      {
        requirement: "Organization administration",
        freelance: "1 owner, 1 warehouse",
        professional: "5 users, 3 agencies, 5 warehouses",
        enterprise: "Reference scope of 25 users and 10 sites",
      },
      {
        requirement: "Inventory workflows",
        freelance: "Up to 500 products",
        professional: "Up to 5,000 products",
        enterprise: "Up to 50,000 products in the reference scope",
      },
      {
        requirement: "Requests and approvals",
        freelance: "Limited operating need",
        professional: "Team approval workflows",
        enterprise: "Configured governance model",
      },
      {
        requirement: "Warehouses and locations",
        freelance: "Focused footprint",
        professional: "Growing operational footprint",
        enterprise: "Multi-site planning",
      },
      {
        requirement: "Offline continuity",
        freelance: "Selected supported workflows",
        professional: "Selected supported workflows",
        enterprise: "Assessed by device and deployment",
      },
      {
        requirement: "Reporting and exports",
        freelance: "Core visibility",
        professional: "Operational reports and exports",
        enterprise: "Scope confirmed in writing",
      },
      {
        requirement: "Onboarding and support",
        freelance: "Standard intake",
        professional: "Commercially confirmed",
        enterprise: "Contract-defined",
      },
      {
        requirement: "Commercial commitment",
        freelance: "$0",
        professional: "$49/month annual or $59 monthly",
        enterprise: "From $299/month on an annual contract",
      },
    ],
    sizingLabel: "Plan sizing",
    sizingTitle: "What determines the right commercial scope",
    sizingBody:
      "A useful proposal starts with the operating reality. These four inputs shape the recommended plan and any implementation work.",
    sizingItems: [
      {
        number: "01",
        title: "Operating footprint",
        body: "Organizations, agencies, warehouses, bins, teams, and expected growth.",
      },
      {
        number: "02",
        title: "Workflow depth",
        body: "Catalog, procurement, quotations, purchase orders, receipts, approvals, movements, and reporting.",
      },
      {
        number: "03",
        title: "Control requirements",
        body: "Roles, read and write permissions, MFA expectations, audit needs, and separation of duties.",
      },
      {
        number: "04",
        title: "Deployment conditions",
        body: "Connectivity, devices, offline requirements, integrations, data migration, and service expectations.",
      },
    ],
    faqLabel: "Pricing questions",
    faqTitle: "Details procurement teams usually need",
    faqBody:
      "These answers clarify the current commercial boundary. Contracted terms take priority whenever they differ from this page.",
    faqs: [
      {
        question: "How is final Professional pricing determined?",
        answer:
          "Professional costs $59 month-to-month or $588 when billed annually, equivalent to $49 per month. Add-on users, warehouses, storage, onboarding, applicable taxes, and any exceptional deployment work are charged separately.",
      },
      {
        question: "Can I upgrade or downgrade directly in the application?",
        answer:
          "The application can record a plan value, but a selector does not currently complete payment or amend a contract. Paid plan changes should be confirmed with YowSpare so access and commercial records remain aligned.",
      },
      {
        question: "Can my organization evaluate Professional first?",
        answer:
          "A 14-day Professional evaluation can be requested before subscription. Its scope and activation are confirmed by YowSpare while automated checkout and entitlement activation are being finalized.",
      },
      {
        question: "Is every feature available offline?",
        answer:
          "No. Selected workflows can continue with local data, but support varies by device, workflow, configuration, and synchronization state. Critical operations may require a live connection.",
      },
      {
        question: "Are integrations and migration included?",
        answer:
          "They require discovery. Source systems, data quality, API access, mapping, validation, and deployment responsibilities are scoped before they become a commercial commitment.",
      },
      {
        question: "Where are security and legal commitments defined?",
        answer:
          "The Security, Privacy, and Terms pages describe the public baseline. Deployment-specific or enterprise commitments must appear in the applicable Order Form, data-processing agreement, or service-level agreement.",
      },
    ],
    relatedSecurity: "Security",
    relatedPrivacy: "Privacy",
    relatedTerms: "Terms",
    ctaTitle: "Build a plan around the way your organization actually manages stock",
    ctaBody:
      "Share your number of users and locations, required workflows, deployment constraints, and target timeline. The team will use that context to prepare the next commercial step.",
    ctaPrimary: "Request a pricing discussion",
    ctaSecondary: "Create an entry account",
  },
  fr: {
    heroLabel: "Tarifs",
    heroTitle: "Des tarifs pour les équipes opérationnelles de gestion de stock",
    heroBody:
      "Choisissez un point de départ adapté au fonctionnement actuel de votre organisation, puis étendez la gouvernance, les sites et les engagements de service à mesure que les opérations progressent.",
    heroImageAlt: "Une opération d'entrepôt coordonnée numériquement",
    compareAction: "Comparer les offres",
    salesAction: "Discuter du déploiement",
    commercialLabel: "Modèle commercial",
    commercialTitle: "Une offre doit correspondre au périmètre opérationnel, pas seulement au nombre d'utilisateurs",
    commercialBody:
      "YowSpare combine un abonnement prévisible par organisation avec des utilisateurs, sites, produits et capacités de stockage inclus. Les prix publiés en USD constituent une référence d'achat claire ; la confirmation d'abonnement ou le Bon de commande signé définit la devise finale, les taxes, quotas et engagements de service.",
    commercialFacts: [
      { label: "Devise de référence", value: "USD, avec conversion au checkout lorsqu'elle est disponible" },
      { label: "Facturation Professional", value: "59 USD au mois ou 588 USD facturés annuellement" },
      { label: "Point d'entrée Enterprise", value: "À partir de 299 USD/mois sous contrat annuel" },
    ],
    plansLabel: "Offres",
    plansTitle: "Commencez avec le modèle opérationnel dont vous avez besoin",
    plansBody:
      "Commencez gratuitement, adoptez un tarif d'équipe publié ou contractualisez un déploiement Enterprise. Les taxes ne sont pas incluses et tout engagement propre au déploiement est confirmé avant l'activation payante.",
    recommended: "Recommandée pour les équipes",
    tiers: [
      {
        name: "Starter",
        eyebrow: "Accès initial",
        price: "0 USD",
        period: "gratuit, sans carte bancaire",
        description:
          "Pour une activité pilotée par son propriétaire ou une petite organisation qui structure son registre de stock.",
        fit: "Profil adapté : un opérateur responsable et un périmètre opérationnel ciblé.",
        features: [
          "1 propriétaire d'organisation et 1 entrepôt",
          "Jusqu'à 500 produits et 500 Mo de fichiers",
          "Fiches produits, catégories, fournisseurs, réceptions et stock",
          "Mouvements essentiels et continuité hors ligne sélectionnée",
          "Canal de support standard",
        ],
        action: "Créer un compte",
        href: "/register",
        highlighted: false,
      },
      {
        name: "Professional",
        eyebrow: "Opérations administrées",
        price: "49 USD / mois",
        period: "588 USD facturés annuellement ; ou 59 USD au mois",
        description:
          "Pour les organisations qui coordonnent employés, permissions, approbations, achats et activités d'entrepôt.",
        fit: "Profil adapté : une équipe en croissance qui exige des droits de lecture et d'écriture responsables.",
        features: [
          "5 utilisateurs, 3 agences et 5 entrepôts inclus",
          "Jusqu'à 5 000 produits et 10 Go de fichiers",
          "Accès par rôles, départements et workflows d'équipe",
          "Demandes, approbations, ordres de travail et achats",
          "Réceptions, traçabilité, rapports et exports PDF/CSV",
        ],
        action: "Demander l'activation Professional",
        href: "/contact",
        highlighted: true,
      },
      {
        name: "Enterprise",
        eyebrow: "Périmètre contractuel",
        price: "À partir de 299 USD / mois",
        period: "contrat annuel ; implémentation facturée séparément",
        description:
          "Pour les organisations multisites qui exigent un déploiement, une intégration, une sécurité ou des services documentés.",
        fit: "Profil adapté : structures opérationnelles complexes et engagements définis par contrat.",
        features: [
          "Périmètre de référence : 25 utilisateurs et 10 sites",
          "Jusqu'à 50 000 produits et 100 Go de fichiers",
          "Configuration multisite et planification du déploiement",
          "Revue du déploiement et de la sécurité",
          "Intégrations, migration, support et objectifs de service définis par écrit",
        ],
        action: "Contacter l'équipe Enterprise",
        href: "/contact",
        highlighted: false,
      },
    ],
    addonsLabel: "Extensions et services",
    addonsTitle: "Étendez Professional sans renégocier tout le contrat",
    addonsBody:
      "Les extensions sont facturées avec l'abonnement. L'accompagnement et l'implémentation Enterprise sont des prestations ponctuelles confirmées avant le démarrage.",
    addons: [
      { price: "7 USD / mois", title: "Utilisateur supplémentaire", body: "Un utilisateur nominatif avec un accès contrôlé par rôle." },
      { price: "10 USD / mois", title: "Entrepôt supplémentaire", body: "Un entrepôt supplémentaire dans l'organisation abonnée." },
      { price: "5 USD / mois", title: "Stockage supplémentaire", body: "10 Go supplémentaires pour les images et fichiers opérationnels." },
      { price: "199 USD une fois", title: "Accompagnement Professional", body: "Une session guidée pour la structure, les accès et les premiers workflows." },
      { price: "1 500-10 000 USD", title: "Implémentation Enterprise", body: "Migration, intégration, formation et déploiement établis sur devis." },
    ],
    planNoticeTitle: "Avant de sélectionner une offre payante",
    planNoticeBody:
      "Le sélecteur d'offre actuellement visible dans l'application enregistre un contexte de compte ; il ne réalise pas à lui seul le checkout ou le paiement. Professional et Enterprise sont activés uniquement après la réussite du devis ou du paiement, la confirmation d'abonnement ou le Bon de commande applicable.",
    compareLabel: "Comparaison des offres",
    compareTitle: "Comparez selon le besoin opérationnel",
    compareBody:
      "Cette comparaison constitue un guide commercial et ne remplace pas le Bon de commande final. La disponibilité peut aussi dépendre des permissions, services connectés, appareils compatibles et paramètres de déploiement.",
    compareHeaders: ["Besoin", "Starter", "Professional", "Enterprise"],
    comparison: [
      {
        requirement: "Modèle opérationnel principal",
        freelance: "Une activité pilotée par son propriétaire",
        professional: "Organisation administrée",
        enterprise: "Organisation complexe ou multisite",
      },
      {
        requirement: "Administration de l'organisation",
        freelance: "1 propriétaire, 1 entrepôt",
        professional: "5 utilisateurs, 3 agences, 5 entrepôts",
        enterprise: "Référence de 25 utilisateurs et 10 sites",
      },
      {
        requirement: "Workflows de stock",
        freelance: "Jusqu'à 500 produits",
        professional: "Jusqu'à 5 000 produits",
        enterprise: "Jusqu'à 50 000 produits dans le périmètre de référence",
      },
      {
        requirement: "Demandes et approbations",
        freelance: "Besoin opérationnel limité",
        professional: "Circuits d'approbation d'équipe",
        enterprise: "Modèle de gouvernance configuré",
      },
      {
        requirement: "Entrepôts et emplacements",
        freelance: "Périmètre ciblé",
        professional: "Périmètre opérationnel en croissance",
        enterprise: "Planification multisite",
      },
      {
        requirement: "Continuité hors ligne",
        freelance: "Workflows sélectionnés et compatibles",
        professional: "Workflows sélectionnés et compatibles",
        enterprise: "Évaluée selon les appareils et le déploiement",
      },
      {
        requirement: "Rapports et exports",
        freelance: "Visibilité essentielle",
        professional: "Rapports opérationnels et exports",
        enterprise: "Périmètre confirmé par écrit",
      },
      {
        requirement: "Accompagnement et support",
        freelance: "Canal standard",
        professional: "Confirmation commerciale",
        enterprise: "Définis par contrat",
      },
      {
        requirement: "Engagement commercial",
        freelance: "0 USD",
        professional: "49 USD/mois en annuel ou 59 USD au mois",
        enterprise: "À partir de 299 USD/mois sous contrat annuel",
      },
    ],
    sizingLabel: "Dimensionnement",
    sizingTitle: "Ce qui détermine le bon périmètre commercial",
    sizingBody:
      "Une proposition utile commence par la réalité opérationnelle. Ces quatre éléments orientent l'offre recommandée et le travail de mise en œuvre éventuel.",
    sizingItems: [
      {
        number: "01",
        title: "Périmètre opérationnel",
        body: "Organisations, agences, entrepôts, cases, équipes et croissance attendue.",
      },
      {
        number: "02",
        title: "Profondeur des workflows",
        body: "Catalogue, achats, devis, commandes, réceptions, approbations, mouvements et rapports.",
      },
      {
        number: "03",
        title: "Exigences de contrôle",
        body: "Rôles, droits de lecture et d'écriture, attentes MFA, besoins d'audit et séparation des responsabilités.",
      },
      {
        number: "04",
        title: "Conditions de déploiement",
        body: "Connectivité, appareils, hors ligne, intégrations, migration des données et attentes de service.",
      },
    ],
    faqLabel: "Questions tarifaires",
    faqTitle: "Les précisions généralement attendues par les équipes achats",
    faqBody:
      "Ces réponses précisent la frontière commerciale actuelle. Les conditions contractuelles prévalent lorsqu'elles diffèrent de cette page.",
    faqs: [
      {
        question: "Comment le prix final de l'offre Professional est-il déterminé ?",
        answer:
          "Professional coûte 59 USD au mois ou 588 USD lorsqu'il est facturé annuellement, soit 49 USD par mois. Les utilisateurs, entrepôts, stockages, accompagnements, taxes applicables et travaux de déploiement exceptionnels sont facturés séparément.",
      },
      {
        question: "Puis-je changer d'offre directement dans l'application ?",
        answer:
          "L'application peut enregistrer une valeur d'offre, mais un sélecteur ne réalise pas encore le paiement et ne modifie pas un contrat. Les changements d'offre payante doivent être confirmés avec YowSpare afin d'aligner les accès et les documents commerciaux.",
      },
      {
        question: "Mon organisation peut-elle d'abord évaluer Professional ?",
        answer:
          "Une évaluation Professional de 14 jours peut être demandée avant l'abonnement. Son périmètre et son activation sont confirmés par YowSpare pendant la finalisation du checkout automatisé et de l'activation des droits.",
      },
      {
        question: "Toutes les fonctionnalités sont-elles disponibles hors ligne ?",
        answer:
          "Non. Certains workflows peuvent continuer avec des données locales, mais la compatibilité varie selon l'appareil, le workflow, la configuration et l'état de synchronisation. Des opérations critiques peuvent exiger une connexion active.",
      },
      {
        question: "Les intégrations et la migration sont-elles incluses ?",
        answer:
          "Elles nécessitent une étude. Les systèmes sources, la qualité des données, les accès API, la correspondance des champs, la validation et les responsabilités de déploiement sont cadrés avant de constituer un engagement commercial.",
      },
      {
        question: "Où sont définis les engagements de sécurité et juridiques ?",
        answer:
          "Les pages Sécurité, Confidentialité et Conditions décrivent le socle public. Les engagements propres à un déploiement ou à une organisation doivent figurer dans le Bon de commande, l'accord de traitement des données ou l'accord de niveau de service applicable.",
      },
    ],
    relatedSecurity: "Sécurité",
    relatedPrivacy: "Confidentialité",
    relatedTerms: "Conditions",
    ctaTitle: "Construisez une offre autour de la manière dont votre organisation gère réellement son stock",
    ctaBody:
      "Indiquez le nombre d'utilisateurs et de sites, les workflows requis, les contraintes de déploiement et votre calendrier. L'équipe utilisera ce contexte pour préparer la prochaine étape commerciale.",
    ctaPrimary: "Demander un échange tarifaire",
    ctaSecondary: "Créer un compte initial",
  },
} satisfies Record<Language, Record<string, unknown>>;

export default function PricingPage() {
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
            <a href="#plans" className={marketingPrimaryButton}>
              {content.compareAction}
            </a>
            <Link href="/contact" className={marketingSecondaryButton}>
              {content.salesAction}
            </Link>
          </>
        }
      />

      <MarketingSection>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.8fr)] lg:items-start">
          <Reveal3D>
            <MarketingHeading
              title={content.commercialLabel}
              subtitle={content.commercialTitle}
              intro={<p>{content.commercialBody}</p>}
            />
          </Reveal3D>
          <Reveal3D delay={100} className="rounded-2xl border border-blue-100 bg-[#f6f9fc] p-6 dark:border-slate-800 dark:bg-slate-900">
            <dl className="divide-y divide-blue-100 dark:divide-slate-800">
              {content.commercialFacts.map((fact) => (
                <div key={fact.label} className="py-3 first:pt-0 last:pb-0">
                  <dt className="text-sm text-slate-500 dark:text-slate-400">{fact.label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-950 dark:text-white">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal3D>
        </div>
      </MarketingSection>

      <MarketingSection
        id="plans"
        tone="tint"
        className="scroll-mt-20"
        title={content.plansLabel}
        subtitle={content.plansTitle}
        intro={<p>{content.plansBody}</p>}
      >
        <div className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
          {content.tiers.map((tier, index) => (
            <Reveal3D
              key={tier.name}
              delay={index * 80}
              className={`relative flex h-full flex-col rounded-2xl border bg-white p-6 sm:p-7 dark:bg-slate-950 ${
                tier.highlighted
                  ? "border-blue-500 shadow-[0_30px_80px_-30px_rgba(37,99,235,0.55)] ring-4 ring-blue-500/10 lg:-mt-3 lg:mb-3"
                  : "border-slate-200 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.3)] dark:border-slate-800"
              }`}
            >
              {tier.highlighted ? (
                <span className="absolute -top-3 left-6 rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
                  {content.recommended}
                </span>
              ) : null}
              <h3 className="text-2xl font-bold text-slate-950 dark:text-white">{tier.name}</h3>
              <p className="mt-1 text-sm font-medium text-blue-700 dark:text-blue-400">{tier.eyebrow}</p>
              <div className="mt-6">
                <p className="text-4xl font-bold tracking-tight text-slate-950 dark:text-white">{tier.price}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tier.period}</p>
              </div>
              <p className="mt-5 text-sm leading-6 text-slate-600 dark:text-slate-300">{tier.description}</p>
              <p className="mt-4 rounded-lg bg-[#f6f9fc] px-3 py-2.5 text-sm font-medium leading-6 text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                {tier.fit}
              </p>
              <ul className="mt-6 flex-1 space-y-3">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                      <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth={3}>
                        <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={tier.href}
                className={`mt-8 w-full ${tier.highlighted ? marketingPrimaryButton : marketingSecondaryButton}`}
              >
                {tier.action}
              </Link>
            </Reveal3D>
          ))}
        </div>

        <div className="mt-20">
          <Reveal3D>
            <MarketingHeading
              as="h3"
              title={content.addonsLabel}
              subtitle={content.addonsTitle}
              intro={<p>{content.addonsBody}</p>}
            />
          </Reveal3D>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {content.addons.map((addon, index) => (
              <Reveal3D
                key={addon.title}
                delay={index * 60}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950"
              >
                <p className="text-lg font-bold text-blue-700 dark:text-blue-400">{addon.price}</p>
                <h4 className="mt-2 font-semibold text-slate-950 dark:text-white">{addon.title}</h4>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{addon.body}</p>
              </Reveal3D>
            ))}
          </div>
        </div>

        <Reveal3D className="mt-8 rounded-2xl border border-blue-200 bg-blue-50 p-5 sm:p-6 dark:border-blue-900 dark:bg-blue-950/30">
          <h3 className="font-semibold text-slate-950 dark:text-white">{content.planNoticeTitle}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{content.planNoticeBody}</p>
        </Reveal3D>
      </MarketingSection>

      <MarketingSection title={content.compareLabel} subtitle={content.compareTitle} intro={<p>{content.compareBody}</p>}>
        <Reveal3D className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[800px] border-collapse text-left">
            <thead className="bg-[#f6f9fc] dark:bg-slate-900">
              <tr>
                {content.compareHeaders.map((header, index) => (
                  <th
                    key={header}
                    scope="col"
                    className={`border-b border-slate-200 px-5 py-4 dark:border-slate-800 ${index === 2 ? "text-blue-700 dark:text-blue-400" : ""}`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {content.comparison.map((row) => (
                <tr key={row.requirement}>
                  <th scope="row" className="w-[22%] px-5 py-4 text-sm font-semibold normal-case tracking-normal text-slate-950 dark:text-white">
                    {row.requirement}
                  </th>
                  <td className="w-[26%] px-5 py-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{row.freelance}</td>
                  <td className="w-[26%] bg-blue-50/60 px-5 py-4 text-sm font-medium leading-6 text-slate-800 dark:bg-blue-950/20 dark:text-slate-200">
                    {row.professional}
                  </td>
                  <td className="w-[26%] px-5 py-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{row.enterprise}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal3D>
      </MarketingSection>

      <MarketingSection tone="tint" title={content.sizingLabel} subtitle={content.sizingTitle} intro={<p>{content.sizingBody}</p>}>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {content.sizingItems.map((item, index) => (
            <MarketingCard key={item.number} index={item.number} title={item.title} delay={index * 70}>
              <p>{item.body}</p>
            </MarketingCard>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection title={content.faqLabel} subtitle={content.faqTitle} intro={<p>{content.faqBody}</p>}>
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {content.faqs.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-slate-200 bg-white transition open:border-blue-200 hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900"
            >
              <summary className="flex cursor-pointer list-none items-start justify-between gap-5 p-5 font-semibold text-slate-950 dark:text-white [&::-webkit-details-marker]:hidden">
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition group-open:rotate-180 group-open:border-blue-300 group-open:text-blue-600 dark:border-slate-700"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </summary>
              <p className="border-t border-slate-100 p-5 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
        <nav aria-label={content.faqLabel} className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
          <Link href="/security" className="text-blue-700 hover:underline dark:text-blue-400">{content.relatedSecurity}</Link>
          <Link href="/privacy" className="text-blue-700 hover:underline dark:text-blue-400">{content.relatedPrivacy}</Link>
          <Link href="/terms" className="text-blue-700 hover:underline dark:text-blue-400">{content.relatedTerms}</Link>
        </nav>
      </MarketingSection>

      <MarketingCtaPanel
        title={content.ctaTitle}
        body={<p>{content.ctaBody}</p>}
        actions={
          <>
            <Link href="/contact" className={marketingPrimaryButton}>
              {content.ctaPrimary}
            </Link>
            <Link href="/register" className={marketingSecondaryButton}>
              {content.ctaSecondary}
            </Link>
          </>
        }
      />
    </div>
  );
}
