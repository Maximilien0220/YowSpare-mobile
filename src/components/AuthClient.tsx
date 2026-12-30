"use client";

import Image from "next/image";
import Link from "next/link";

import MarketingShell from "@/components/MarketingShell";
import { useT } from "@/components/i18n/useT";
import InventoryFlow3D from "@/components/landing/InventoryFlow3D";
import InventoryRecordShowcase from "@/components/landing/InventoryRecordShowcase";
import LandingFeature from "@/components/landing/LandingFeature";
import LandingHero from "@/components/landing/LandingHero";
import { Reveal3D } from "@/components/landing/LandingMotion";
import { withAppBasePath } from "@/lib/basePath";

type Language = "en" | "fr";

const copy = {
  en: {
    heroTitleLead: "Inventory operations, from request to",
    heroTitleHighlight: "exact location.",
    heroBody:
      "Connect requests, approvals, purchasing, receipts, locations, and traceability in one accountable flow.",
    heroPrimary: "Explore the product",
    heroSecondary: "Book a product tour",
    heroAlt: "YowSpare inventory operations dashboard",
    heroChips: [
      { icon: "approve", title: "PO-0318 approved", meta: "Purchasing · just now" },
      { icon: "receive", title: "48 units received", meta: "GRN-0381 · Main warehouse" },
      { icon: "locate", title: "Bin A-03-2", meta: "Hydraulic pump HP-220" },
      { icon: "alert", title: "6 items below minimum", meta: "Reorder suggested" },
    ],
    signals: ["Organization-aware", "Role-governed", "Traceable by design"],
    ecosystemAria: "Connected Yowyob services",
    brandKsm: "Identity and organizations",
    brandYowyob: "Digital ecosystem",
    statementLabel: "The YowSpare record",
    statementTitleLead: "Every unit carries",
    statementTitleHighlight: "its whole story.",
    statementBody:
      "Other tools show you a number. YowSpare shows you why it is there: who asked, who approved, which supplier delivered, who received it, and the exact shelf it sits on.",
    record: {
      kicker: "Stock record",
      verified: "Verified",
      product: "Hydraulic pump HP-220",
      reference: "SKU HP-220-24V",
      quantity: "48",
      unit: "units on hand",
      location: "Aisle A · Rack 03 · Bin 2",
      footnote: "Six linked facts stand behind this number.",
    },
    layers: [
      { icon: "request", label: "The need", value: "REQ-1042", detail: "Maintenance workshop" },
      { icon: "approve", label: "The decision", value: "Approved", detail: "Workshop manager" },
      { icon: "document", label: "The supplier", value: "PO-0318", detail: "Quotation accepted" },
      { icon: "receive", label: "The receipt", value: "GRN-0381", detail: "48 checked in" },
      { icon: "user", label: "The actor", value: "Posted by storekeeper", detail: "Role-checked action" },
      { icon: "locate", label: "The position", value: "Bin A-03-2", detail: "Main warehouse" },
    ],
    proofPoints: [
      { title: "Who asked", body: "Every movement starts from a recorded need." },
      { title: "Who approved", body: "Decisions follow your roles and permissions." },
      { title: "Who delivered", body: "Supplier documents stay attached to the stock." },
      { title: "Where it sits", body: "Down to the aisle, rack, and bin." },
    ],
    flowLabel: "From need to shelf",
    flowTitle: "Five steps. One unbroken trail.",
    flow: [
      { number: "01", title: "Request", detail: "Teams raise the need", icon: "request" },
      { number: "02", title: "Approve", detail: "Managers decide", icon: "approve" },
      { number: "03", title: "Procure", detail: "Suppliers quote and ship", icon: "procure" },
      { number: "04", title: "Receive", detail: "Goods are checked in", icon: "receive" },
      { number: "05", title: "Locate", detail: "Stock lands in its bin", icon: "locate" },
    ],
    catalogLabel: "Catalog and controls",
    catalogTitle: "Standardize every item before it reaches stock.",
    catalogBody:
      "Manage products, categories, images, units, cost information, and minimum or maximum thresholds from one controlled catalog.",
    catalogPoints: ["Images, units, and costs in one place", "Minimum and maximum thresholds per item", "Clean data before the first movement"],
    catalogAlt: "YowSpare product catalog",
    governanceLabel: "Organization governance",
    governanceTitle: "Your structure defines how work moves.",
    governanceBody:
      "Owners configure organizations, agencies, departments, members, settings, and custom roles. Protected actions remain tied to explicit backend permissions.",
    governancePoints: ["Agencies, departments, and members", "Custom roles for every team", "Permissions enforced by the backend"],
    governanceAlt: "YowSpare enterprise and organization settings",
    finalLabel: "Accountable inventory starts with connected context",
    finalTitle: "Make every stock movement answerable.",
    finalBody: "Bring your locations, roles, approval flow, and warehouse model into one operating system.",
    finalPrimary: "Start with YowSpare",
    finalSecondary: "Talk to the team",
  },
  fr: {
    heroTitleLead: "Les opérations de stock, de la demande à",
    heroTitleHighlight: "l'emplacement exact.",
    heroBody:
      "Reliez demandes, approbations, achats, réceptions, emplacements et traçabilité dans un flux responsable.",
    heroPrimary: "Découvrir le produit",
    heroSecondary: "Réserver une visite",
    heroAlt: "Tableau de bord des opérations de stock YowSpare",
    heroChips: [
      { icon: "approve", title: "BC-0318 approuvé", meta: "Achats · à l'instant" },
      { icon: "receive", title: "48 unités reçues", meta: "BR-0381 · Entrepôt principal" },
      { icon: "locate", title: "Casier A-03-2", meta: "Pompe hydraulique HP-220" },
      { icon: "alert", title: "6 articles sous le minimum", meta: "Réapprovisionnement suggéré" },
    ],
    signals: ["Contexte organisationnel", "Rôles maîtrisés", "Traçabilité native"],
    ecosystemAria: "Services connectés de Yowyob",
    brandKsm: "Identité et organisations",
    brandYowyob: "Écosystème numérique",
    statementLabel: "Le registre YowSpare",
    statementTitleLead: "Chaque unité porte",
    statementTitleHighlight: "toute son histoire.",
    statementBody:
      "Les autres outils affichent un chiffre. YowSpare explique pourquoi il est là : qui l'a demandé, qui l'a approuvé, quel fournisseur l'a livré, qui l'a réceptionné et sur quelle étagère il se trouve.",
    record: {
      kicker: "Fiche de stock",
      verified: "Vérifié",
      product: "Pompe hydraulique HP-220",
      reference: "Réf. HP-220-24V",
      quantity: "48",
      unit: "unités en stock",
      location: "Allée A · Rack 03 · Casier 2",
      footnote: "Six faits reliés justifient ce chiffre.",
    },
    layers: [
      { icon: "request", label: "Le besoin", value: "DEM-1042", detail: "Atelier de maintenance" },
      { icon: "approve", label: "La décision", value: "Approuvée", detail: "Chef d'atelier" },
      { icon: "document", label: "Le fournisseur", value: "BC-0318", detail: "Devis accepté" },
      { icon: "receive", label: "La réception", value: "BR-0381", detail: "48 réceptionnées" },
      { icon: "user", label: "L'acteur", value: "Saisi par le magasinier", detail: "Action contrôlée par rôle" },
      { icon: "locate", label: "La position", value: "Casier A-03-2", detail: "Entrepôt principal" },
    ],
    proofPoints: [
      { title: "Qui a demandé", body: "Chaque mouvement part d'un besoin enregistré." },
      { title: "Qui a approuvé", body: "Les décisions suivent vos rôles et permissions." },
      { title: "Qui a livré", body: "Les documents fournisseurs restent liés au stock." },
      { title: "Où il se trouve", body: "Jusqu'à l'allée, au rack et au casier." },
    ],
    flowLabel: "Du besoin à l'étagère",
    flowTitle: "Cinq étapes. Une trace continue.",
    flow: [
      { number: "01", title: "Demander", detail: "Les équipes expriment le besoin", icon: "request" },
      { number: "02", title: "Approuver", detail: "Les responsables décident", icon: "approve" },
      { number: "03", title: "Acheter", detail: "Les fournisseurs chiffrent et livrent", icon: "procure" },
      { number: "04", title: "Réceptionner", detail: "La marchandise est contrôlée", icon: "receive" },
      { number: "05", title: "Localiser", detail: "Le stock rejoint son casier", icon: "locate" },
    ],
    catalogLabel: "Catalogue et contrôles",
    catalogTitle: "Standardisez chaque article avant son entrée en stock.",
    catalogBody:
      "Gérez produits, catégories, images, unités, coûts et seuils minimum ou maximum depuis un catalogue maîtrisé.",
    catalogPoints: ["Images, unités et coûts au même endroit", "Seuils minimum et maximum par article", "Des données propres dès le premier mouvement"],
    catalogAlt: "Catalogue de produits YowSpare",
    governanceLabel: "Gouvernance de l'organisation",
    governanceTitle: "Votre structure définit la circulation du travail.",
    governanceBody:
      "Les propriétaires configurent organisations, agences, départements, membres, paramètres et rôles personnalisés. Les actions protégées restent liées aux permissions explicites du backend.",
    governancePoints: ["Agences, départements et membres", "Des rôles sur mesure pour chaque équipe", "Permissions appliquées par le backend"],
    governanceAlt: "Paramètres d'entreprise et d'organisation YowSpare",
    finalLabel: "Un stock responsable commence par un contexte connecté",
    finalTitle: "Rendez chaque mouvement de stock explicable.",
    finalBody: "Réunissez vos sites, rôles, approbations et modèles d'entrepôt dans un même système opérationnel.",
    finalPrimary: "Commencer avec YowSpare",
    finalSecondary: "Échanger avec l'équipe",
  },
} as const;

const primaryButton =
  "group inline-flex min-h-12 items-center rounded-md bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(37,99,235,0.7)] transition hover:-translate-y-0.5 hover:bg-blue-700";
const secondaryButton =
  "inline-flex min-h-12 items-center rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

export default function AuthClient() {
  const { lang } = useT();
  const language: Language = lang === "fr" ? "fr" : "en";
  const content = copy[language];

  return (
    <MarketingShell>
      <LandingHero
        titleLead={content.heroTitleLead}
        titleHighlight={content.heroTitleHighlight}
        body={content.heroBody}
        imageAlt={content.heroAlt}
        signals={content.signals}
        chips={content.heroChips}
        actions={
          <>
            <Link href="/demo#yowspare-demo" className={primaryButton}>
              {content.heroPrimary}
              <span className="ml-2 transition group-hover:translate-x-1" aria-hidden="true">→</span>
            </Link>
            <Link href="/contact" className={secondaryButton}>{content.heroSecondary}</Link>
          </>
        }
      />

      <section
        aria-label={content.ecosystemAria}
        className="overflow-hidden border-b border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="mx-auto max-w-3xl overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          <div className="ecosystem-marquee flex">
            {[0, 1].map((group) => (
              <div
                key={group}
                aria-hidden={group === 1 ? true : undefined}
                className="flex min-w-full shrink-0 items-center justify-around gap-12 px-8"
              >
                <Brand src="/icons/KsmIcon.png" alt="KSM" name="KSM" role={content.brandKsm} contain />
                <Brand src="/images/marketing/yowyob.png" alt="Yowyob" name="Yowyob" role={content.brandYowyob} wide />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-gradient-to-b from-white via-[#f6f9fc] to-white py-24 text-slate-950 lg:py-32 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950 dark:text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-72 h-[36rem] w-[56rem] -translate-x-1/2 rounded-full bg-blue-100/80 blur-[130px] dark:bg-blue-600/20" />
        </div>

        <InventoryRecordShowcase
          label={content.statementLabel}
          titleLead={content.statementTitleLead}
          titleHighlight={content.statementTitleHighlight}
          body={content.statementBody}
          record={content.record}
          layers={content.layers}
          proofPoints={content.proofPoints}
        />

        <div className="mx-auto mt-24 max-w-7xl px-6 lg:mt-32 lg:px-8">
          <Reveal3D className="mb-10 text-center">
            <h3 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">{content.flowLabel}</h3>
            <p className="mt-4 text-xl font-semibold leading-snug text-blue-700 sm:text-2xl dark:text-blue-400">{content.flowTitle}</p>
          </Reveal3D>
          <Reveal3D delay={100}>
            <InventoryFlow3D steps={content.flow} />
          </Reveal3D>
        </div>
      </section>

      <section className="overflow-hidden bg-white py-24 dark:bg-slate-950 lg:py-36">
        <div className="mx-auto max-w-7xl space-y-28 px-6 lg:space-y-40 lg:px-8">
          <LandingFeature
            label={content.catalogLabel}
            title={content.catalogTitle}
            body={content.catalogBody}
            points={content.catalogPoints}
            src="/images/marketing/catalog.png"
            alt={content.catalogAlt}
          />
          <LandingFeature
            label={content.governanceLabel}
            title={content.governanceTitle}
            body={content.governanceBody}
            points={content.governancePoints}
            src="/images/marketing/enterprise.png"
            alt={content.governanceAlt}
            glow="from-orange-400/25 to-blue-500/25"
            reverse
          />
        </div>
      </section>

      <section className="bg-white px-4 pb-24 dark:bg-slate-950 sm:px-6 lg:px-8 lg:pb-32">
        <Reveal3D className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl border border-blue-100 bg-[#f6f9fc] px-6 py-20 text-center shadow-[0_40px_120px_-50px_rgba(37,99,235,0.45)] sm:px-12 lg:py-24 dark:border-slate-800 dark:bg-slate-900">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute left-1/2 top-[-12rem] h-[30rem] w-[40rem] -translate-x-1/2 rounded-full bg-blue-200/70 blur-[120px] dark:bg-blue-600/30" />
            <div className="landing-grid-floor" />
          </div>
          <h2 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            {content.finalLabel}
          </h2>
          <p className="mx-auto mt-5 max-w-3xl text-xl font-semibold leading-snug text-blue-700 sm:text-2xl dark:text-blue-400">
            {content.finalTitle}
          </p>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">{content.finalBody}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/register" className={primaryButton}>
              {content.finalPrimary}
              <span className="ml-2 transition group-hover:translate-x-1" aria-hidden="true">→</span>
            </Link>
            <Link href="/contact" className={secondaryButton}>{content.finalSecondary}</Link>
          </div>
        </Reveal3D>
      </section>
    </MarketingShell>
  );
}

function Brand({
  src,
  alt,
  name,
  role,
  contain = false,
  wide = false,
}: {
  src: string;
  alt: string;
  name: string;
  role: string;
  contain?: boolean;
  wide?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <Image
        src={withAppBasePath(src)}
        alt={alt}
        width={wide ? 72 : 44}
        height={44}
        className={wide ? "h-11 w-[72px] object-contain" : `h-11 w-11 ${contain ? "object-contain" : "rounded-full object-cover"}`}
      />
      <div>
        <p className="font-bold text-slate-950 dark:text-white">{name}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{role}</p>
      </div>
    </div>
  );
}
