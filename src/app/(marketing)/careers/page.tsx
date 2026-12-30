"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import MarketingPageHero from "@/components/MarketingPageHero";
import { Reveal3D } from "@/components/landing/LandingMotion";
import MarketingSection, {
  MarketingCard,
  MarketingCtaPanel,
  MarketingHeading,
  marketingPrimaryButton,
  marketingSecondaryButton,
} from "@/components/marketing/MarketingSection";
import { YOWSPARE_CONTACT_EMAIL } from "@/lib/company";
import { useT } from "@/components/i18n/useT";
import { withAppBasePath } from "@/lib/basePath";

type Language = "en" | "fr";
type LocalizedText = Record<Language, string>;

type TalentTeam = {
  id: string;
  name: LocalizedText;
};

type TalentProfile = {
  id: string;
  teamId: string;
  title: LocalizedText;
  summary: LocalizedText;
  expertise: Record<Language, string[]>;
  outcomes: Record<Language, string[]>;
  fit: Record<Language, string[]>;
};

const teams: TalentTeam[] = [
  { id: "engineering", name: { en: "Engineering", fr: "Ingénierie" } },
  { id: "customer", name: { en: "Customer operations", fr: "Opérations client" } },
  { id: "growth", name: { en: "Growth and partnerships", fr: "Croissance et partenariats" } },
];

const talentProfiles: TalentProfile[] = [
  {
    id: "product-engineer",
    teamId: "engineering",
    title: { en: "Product Engineer, Platform", fr: "Ingénieur produit, plateforme" },
    summary: {
      en: "Build dependable inventory workflows across YowSpare and its offline-capable application layer.",
      fr: "Construire des workflows de stock fiables dans YowSpare et sa couche applicative capable de fonctionner hors ligne.",
    },
    expertise: {
      en: ["React", "Next.js", "TypeScript", "Accessible UI", "Offline-capable applications"],
      fr: ["React", "Next.js", "TypeScript", "Interfaces accessibles", "Applications avec mode hors ligne"],
    },
    outcomes: {
      en: [
        "Turn complex warehouse, procurement, and administration requirements into clear product workflows.",
        "Improve frontend reliability, loading performance, responsive behavior, and offline synchronization feedback.",
        "Maintain consistent access-control behavior across navigation, pages, and write actions.",
      ],
      fr: [
        "Transformer des besoins complexes d'entrepôt, d'achat et d'administration en workflows produit clairs.",
        "Améliorer la fiabilité du frontend, les temps de chargement, l'adaptation responsive et le retour de synchronisation hors ligne.",
        "Maintenir un contrôle d'accès cohérent entre la navigation, les pages et les actions d'écriture.",
      ],
    },
    fit: {
      en: [
        "You reason from user workflows and observable system behavior, not only from component requirements.",
        "You can diagnose API, state, rendering, and browser-storage issues across a modern React application.",
        "You write maintainable TypeScript and test high-risk user paths.",
      ],
      fr: [
        "Vous raisonnez à partir des workflows utilisateur et du comportement observable du système, pas uniquement des composants.",
        "Vous savez diagnostiquer les API, l'état, le rendu et le stockage navigateur d'une application React moderne.",
        "Vous écrivez un TypeScript maintenable et testez les parcours utilisateur à risque.",
      ],
    },
  },
  {
    id: "backend-engineer",
    teamId: "engineering",
    title: { en: "Backend and Integration Engineer", fr: "Ingénieur backend et intégration" },
    summary: {
      en: "Strengthen the service boundary between YowSpare workflows and the shared enterprise core-services platform.",
      fr: "Renforcer la frontière de service entre les workflows YowSpare et la plateforme partagée de services d'entreprise.",
    },
    expertise: {
      en: ["Java", "Spring", "Hexagonal architecture", "PostgreSQL", "API integration"],
      fr: ["Java", "Spring", "Architecture hexagonale", "PostgreSQL", "Intégration API"],
    },
    outcomes: {
      en: [
        "Design and maintain domain-focused services for stock, receipts, warehouse allocation, requests, and approvals.",
        "Preserve tenant, organization, agency, and authorization context across service calls.",
        "Improve observability, error contracts, migration safety, and integration test coverage.",
      ],
      fr: [
        "Concevoir et maintenir des services métier pour le stock, les réceptions, l'affectation en entrepôt, les demandes et approbations.",
        "Préserver le contexte tenant, organisation, agence et autorisation entre les appels de services.",
        "Améliorer l'observabilité, les contrats d'erreur, la sécurité des migrations et les tests d'intégration.",
      ],
    },
    fit: {
      en: [
        "You can defend domain boundaries and API contracts with clear technical reasoning.",
        "You understand authentication, multi-tenant authorization, relational data, and failure handling.",
        "You value focused tests, operational diagnostics, and backward-compatible change management.",
      ],
      fr: [
        "Vous savez défendre les frontières métier et les contrats API avec un raisonnement technique clair.",
        "Vous maîtrisez l'authentification, l'autorisation multi-tenant, les données relationnelles et la gestion des échecs.",
        "Vous accordez de l'importance aux tests ciblés, au diagnostic opérationnel et aux évolutions compatibles.",
      ],
    },
  },
  {
    id: "implementation-specialist",
    teamId: "customer",
    title: { en: "Customer Implementation Specialist", fr: "Spécialiste du déploiement client" },
    summary: {
      en: "Help organizations translate real stock processes into a controlled YowSpare configuration and adoption plan.",
      fr: "Aider les organisations à traduire leurs processus de stock en configuration YowSpare maîtrisée et en plan d'adoption.",
    },
    expertise: {
      en: ["Customer onboarding", "Inventory operations", "Process mapping", "Training", "Technical support"],
      fr: ["Onboarding client", "Opérations de stock", "Cartographie des processus", "Formation", "Support technique"],
    },
    outcomes: {
      en: [
        "Map agencies, departments, roles, warehouses, approval paths, and data-import requirements.",
        "Guide customers through pilot validation, user training, launch readiness, and adoption reviews.",
        "Turn recurring customer questions into reproducible documentation and product feedback.",
      ],
      fr: [
        "Cartographier les agences, départements, rôles, entrepôts, circuits d'approbation et besoins d'import de données.",
        "Accompagner la validation pilote, la formation, la préparation au lancement et le suivi de l'adoption.",
        "Transformer les questions récurrentes en documentation reproductible et en retours produit.",
      ],
    },
    fit: {
      en: [
        "You can facilitate a structured conversation with administrators, warehouse users, and decision-makers.",
        "You understand inventory records well enough to identify process and data-quality risks.",
        "You communicate technical limitations precisely and follow issues through resolution.",
      ],
      fr: [
        "Vous savez conduire un échange structuré avec des administrateurs, magasiniers et décideurs.",
        "Vous comprenez suffisamment les données de stock pour identifier les risques de processus et de qualité.",
        "Vous expliquez précisément les limites techniques et suivez les incidents jusqu'à leur résolution.",
      ],
    },
  },
  {
    id: "partnerships-lead",
    teamId: "growth",
    title: { en: "B2B Partnerships and Growth Lead", fr: "Responsable croissance et partenariats B2B" },
    summary: {
      en: "Develop a disciplined commercial pipeline for organizations that need accountable inventory operations.",
      fr: "Développer un pipeline commercial rigoureux auprès des organisations qui recherchent une gestion de stock responsable.",
    },
    expertise: {
      en: ["B2B discovery", "Enterprise sales", "Partnerships", "Commercial operations", "French and English"],
      fr: ["Découverte B2B", "Vente entreprise", "Partenariats", "Opérations commerciales", "Français et anglais"],
    },
    outcomes: {
      en: [
        "Qualify customer problems, buying processes, deployment constraints, and measurable success criteria.",
        "Build partnerships with implementation, technology, and industry stakeholders without overpromising product capability.",
        "Maintain reliable pipeline data and transfer complete commercial context to product and customer teams.",
      ],
      fr: [
        "Qualifier les problèmes clients, processus d'achat, contraintes de déploiement et critères de réussite mesurables.",
        "Construire des partenariats avec des acteurs de l'intégration, de la technologie et des secteurs clients sans surpromettre le produit.",
        "Maintenir des données commerciales fiables et transmettre un contexte complet aux équipes produit et client.",
      ],
    },
    fit: {
      en: [
        "You sell through diagnosis, evidence, and operational value rather than generic software claims.",
        "You can work across international markets with strong written follow-through.",
        "You are comfortable documenting uncertainty and aligning commitments before contracts are signed.",
      ],
      fr: [
        "Vous vendez par le diagnostic, la preuve et la valeur opérationnelle plutôt que par des promesses génériques.",
        "Vous pouvez travailler sur des marchés internationaux avec un suivi écrit rigoureux.",
        "Vous savez documenter les incertitudes et aligner les engagements avant la signature des contrats.",
      ],
    },
  },
];

const copy = {
  en: {
    heroLabel: "Careers at YowSpare",
    heroTitle: "Build software that makes inventory work dependable",
    heroBody:
      "YowSpare brings stock, procurement, warehouse, and approval workflows into one accountable operating system for organizations working across real network and device constraints.",
    heroImageAlt: "A digitally coordinated warehouse and inventory operation",
    explore: "Explore opportunities",
    processLink: "How we hire",
    missionTitle: "Work on problems that matter in daily operations",
    missionBody:
      "The quality of an inventory system is measured on the warehouse floor: whether quantities are trusted, responsibilities are clear, and teams can complete work despite connectivity and operational pressure.",
    missionItems: [
      {
        number: "01",
        title: "Operational reliability",
        body: "Design workflows that preserve stock accuracy and make failure states understandable and recoverable.",
      },
      {
        number: "02",
        title: "Resilient access",
        body: "Keep the product useful under constrained networks without hiding synchronization risk.",
      },
      {
        number: "03",
        title: "Enterprise accountability",
        body: "Connect identity, roles, approvals, records, and audit context across an organization.",
      },
      {
        number: "04",
        title: "Practical product craft",
        body: "Reduce complex business operations to clear interfaces, defensible rules, and maintainable systems.",
      },
    ],
    principlesTitle: "How we work",
    principlesBody:
      "These principles describe the standard we are building toward. Team-specific working arrangements are confirmed for each opportunity.",
    principles: [
      {
        title: "Start with evidence",
        body: "Understand the user, data, constraints, and current system before proposing a solution.",
      },
      {
        title: "Own the complete outcome",
        body: "Carry work through implementation, verification, documentation, and operational follow-up.",
      },
      {
        title: "Write decisions down",
        body: "Make assumptions, tradeoffs, responsibilities, and unresolved risk visible to the team.",
      },
      {
        title: "Protect customer trust",
        body: "Treat access, inventory records, credentials, and commercial promises as serious responsibilities.",
      },
    ],
    opportunitiesLabel: "Opportunities",
    opportunitiesTitle: "Join the YowSpare talent network",
    opportunitiesBody:
      "We are accepting expressions of interest for the capability profiles below. They describe areas we expect to strengthen; they are not a representation that every profile is an active vacancy.",
    statusLabel: "Current status",
    statusValue: "Expressions of interest open",
    statusNote:
      "An active opening will separately state contract type, location, compensation, benefits, start date, and application deadline.",
    allTeams: "All teams",
    teamFilter: "Filter by team",
    profileCount: "profiles",
    profileCountSingle: "profile",
    expertise: "Relevant expertise",
    outcomes: "What you would help deliver",
    fit: "Signals of a strong fit",
    expressInterest: "Express interest",
    candidateTitle: "Candidate commitments",
    candidateItems: [
      "We assess candidates on role-relevant capability, judgment, communication, and demonstrated work.",
      "We welcome reasonable accommodation requests during the selection process.",
      "We handle candidate information according to the Privacy Policy and retain it only as reasonably necessary.",
      "YowSpare does not charge application, interview, equipment-release, or onboarding fees.",
    ],
    safetyTitle: "Recruitment safety",
    safetyBody:
      "Never send a password, MFA code, access token, API key, banking PIN, or payment to apply. Verify unexpected recruitment messages through the official contact page.",
    applyTitle: "Bring us a problem you know how to solve",
    applyBody:
      "Send a concise introduction, the profile that interests you, your location and availability, and links to relevant work. A CV is useful, but evidence of judgment and execution matters more.",
    applyAction: "Submit an expression of interest",
    contactAction: "Ask a careers question",
    privacyAction: "Candidate privacy",
  },
  fr: {
    heroLabel: "Carrières chez YowSpare",
    heroTitle: "Construisez un logiciel qui fiabilise la gestion du stock",
    heroBody:
      "YowSpare réunit le stock, les achats, l'entrepôt et les approbations dans un système d'exploitation responsable, adapté aux contraintes réelles de réseau et d'équipement des organisations.",
    heroImageAlt: "Un entrepôt et ses opérations de stock coordonnés numériquement",
    explore: "Explorer les opportunités",
    processLink: "Notre recrutement",
    missionTitle: "Travaillez sur des problèmes qui comptent au quotidien",
    missionBody:
      "La qualité d'un système de stock se mesure sur le terrain : les quantités sont-elles fiables, les responsabilités sont-elles claires et les équipes peuvent-elles travailler malgré les contraintes de réseau et d'exploitation ?",
    missionItems: [
      {
        number: "01",
        title: "Fiabilité opérationnelle",
        body: "Concevoir des workflows qui préservent l'exactitude du stock et rendent les échecs compréhensibles et récupérables.",
      },
      {
        number: "02",
        title: "Accès résilient",
        body: "Maintenir le produit utile avec un réseau contraint, sans masquer les risques de synchronisation.",
      },
      {
        number: "03",
        title: "Responsabilité d'entreprise",
        body: "Relier identité, rôles, approbations, documents et contexte d'audit dans toute l'organisation.",
      },
      {
        number: "04",
        title: "Conception produit pragmatique",
        body: "Transformer des opérations complexes en interfaces claires, règles défendables et systèmes maintenables.",
      },
    ],
    principlesTitle: "Notre manière de travailler",
    principlesBody:
      "Ces principes décrivent le niveau d'exigence que nous construisons. Les modalités propres à chaque équipe sont confirmées pour chaque opportunité.",
    principles: [
      {
        title: "Commencer par les faits",
        body: "Comprendre l'utilisateur, les données, les contraintes et le système actuel avant de proposer une solution.",
      },
      {
        title: "Assumer le résultat complet",
        body: "Mener le travail jusqu'à l'implémentation, la vérification, la documentation et le suivi opérationnel.",
      },
      {
        title: "Écrire les décisions",
        body: "Rendre visibles les hypothèses, compromis, responsabilités et risques non résolus.",
      },
      {
        title: "Protéger la confiance client",
        body: "Traiter les accès, données de stock, identifiants et promesses commerciales avec rigueur.",
      },
    ],
    opportunitiesLabel: "Opportunités",
    opportunitiesTitle: "Rejoignez le réseau de talents YowSpare",
    opportunitiesBody:
      "Nous acceptons les manifestations d'intérêt pour les profils de compétences ci-dessous. Ils décrivent les domaines que nous prévoyons de renforcer, sans signifier que chaque profil correspond actuellement à un poste vacant.",
    statusLabel: "Statut actuel",
    statusValue: "Manifestations d'intérêt ouvertes",
    statusNote:
      "Toute offre active précisera séparément le contrat, le lieu, la rémunération, les avantages, la date de début et la date limite de candidature.",
    allTeams: "Toutes les équipes",
    teamFilter: "Filtrer par équipe",
    profileCount: "profils",
    profileCountSingle: "profil",
    expertise: "Expertises pertinentes",
    outcomes: "Ce que vous contribueriez à livrer",
    fit: "Signaux d'une bonne adéquation",
    expressInterest: "Manifester son intérêt",
    candidateTitle: "Nos engagements envers les candidats",
    candidateItems: [
      "Nous évaluons les compétences pertinentes, le jugement, la communication et les réalisations démontrées.",
      "Nous accueillons les demandes d'aménagement raisonnable pendant le processus de sélection.",
      "Nous traitons les informations des candidats selon la Politique de confidentialité et uniquement pendant la durée raisonnablement nécessaire.",
      "YowSpare ne facture aucun frais de candidature, d'entretien, de remise d'équipement ou d'onboarding.",
    ],
    safetyTitle: "Sécurité du recrutement",
    safetyBody:
      "N'envoyez jamais de mot de passe, code MFA, jeton d'accès, clé API, code bancaire ou paiement pour candidater. Vérifiez les messages inattendus depuis la page de contact officielle.",
    applyTitle: "Présentez-nous un problème que vous savez résoudre",
    applyBody:
      "Envoyez une courte présentation, le profil visé, votre localisation, votre disponibilité et des liens vers des travaux pertinents. Un CV est utile, mais les preuves de jugement et d'exécution comptent davantage.",
    applyAction: "Envoyer une manifestation d'intérêt",
    contactAction: "Poser une question carrière",
    privacyAction: "Confidentialité des candidats",
  },
} satisfies Record<Language, Record<string, unknown>>;

export default function CareersPage() {
  const { lang } = useT();
  const language: Language = lang === "fr" ? "fr" : "en";
  const content = copy[language];
  const [activeTeam, setActiveTeam] = useState("all");
  const visibleProfiles = talentProfiles.filter(
    (profile) => activeTeam === "all" || profile.teamId === activeTeam,
  );

  return (
    <div className="w-full bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <MarketingPageHero
        title={content.heroTitle as string}
        body={content.heroBody as string}
        align="left"
        actions={
          <>
            <a
              href="#opportunities"
              className={marketingPrimaryButton}
            >
              {content.explore as string}
            </a>
            <a
              href="#hiring-process"
              className={marketingSecondaryButton}
            >
              {content.processLink as string}
            </a>
          </>
        }
        visual={
          <div className="relative aspect-[16/7] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.12)] dark:border-slate-800 dark:bg-slate-900">
            <Image
              src={withAppBasePath("/images/yowspare-product-aisle-v1.webp")}
              alt={content.heroImageAlt as string}
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1216px"
              className="object-cover object-center"
            />
          </div>
        }
      />

      <MarketingSection title={content.missionTitle as string} intro={<p>{content.missionBody as string}</p>}>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {(content.missionItems as Array<{ number: string; title: string; body: string }>).map((item, index) => (
            <MarketingCard key={item.number} index={item.number} title={item.title} delay={index * 70}>
              <p>{item.body}</p>
            </MarketingCard>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection id="hiring-process" tone="tint">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
          <Reveal3D>
            <MarketingHeading title={content.principlesTitle as string} intro={<p>{content.principlesBody as string}</p>} />
          </Reveal3D>
          <div className="grid gap-4">
            {(content.principles as Array<{ title: string; body: string }>).map((principle, index) => (
              <Reveal3D
                key={principle.title}
                delay={index * 60}
                className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <h3 className="font-semibold text-slate-950 dark:text-white">{principle.title}</h3>
                <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{principle.body}</p>
              </Reveal3D>
            ))}
          </div>
        </div>
      </MarketingSection>

      <section id="opportunities" className="scroll-mt-20 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            <Reveal3D>
              <MarketingHeading
                title={content.opportunitiesLabel as string}
                subtitle={content.opportunitiesTitle as string}
                intro={<p>{content.opportunitiesBody as string}</p>}
              />
            </Reveal3D>
            <Reveal3D delay={100} className="rounded-2xl border border-blue-100 bg-[#f6f9fc] p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">{content.statusLabel as string}</p>
              <p className="mt-2 font-semibold text-slate-950 dark:text-white">{content.statusValue as string}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{content.statusNote as string}</p>
            </Reveal3D>
          </div>

          <div className="mt-12 flex flex-wrap items-end justify-between gap-5">
            <div>
              <label htmlFor="careers-team" className="text-sm font-semibold text-slate-900 dark:text-white">
                {content.teamFilter as string}
              </label>
              <select
                id="careers-team"
                value={activeTeam}
                onChange={(event) => setActiveTeam(event.target.value)}
                className="mt-2 block min-h-11 w-full min-w-56 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="all">{content.allTeams as string}</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name[language]}
                  </option>
                ))}
              </select>
            </div>
            <p aria-live="polite" className="text-sm text-slate-500 dark:text-slate-400">
              {visibleProfiles.length} {visibleProfiles.length === 1 ? (content.profileCountSingle as string) : (content.profileCount as string)}
            </p>
          </div>

          <div className="mt-6 grid gap-4">
            {visibleProfiles.map((profile) => {
              const team = teams.find((item) => item.id === profile.teamId);
              const subject = encodeURIComponent(`YowSpare talent network: ${profile.title[language]}`);

              return (
                <details
                  key={profile.id}
                  className="group rounded-2xl border border-slate-200 bg-white transition open:border-blue-200 open:shadow-[0_18px_50px_-30px_rgba(37,99,235,0.45)] hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900"
                >
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 p-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0">
                      <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">{team?.name[language]}</span>
                      <span className="mt-1 block text-xl font-semibold text-slate-950 dark:text-white">{profile.title[language]}</span>
                      <span className="mt-2 block max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                        {profile.summary[language]}
                      </span>
                      <span className="mt-4 flex flex-wrap gap-2">
                        {profile.expertise[language].map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {skill}
                          </span>
                        ))}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition group-open:rotate-180 group-open:border-blue-300 group-open:text-blue-600 dark:border-slate-700"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </summary>

                  <div className="grid gap-8 border-t border-slate-100 p-6 md:grid-cols-2 dark:border-slate-800">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{content.outcomes as string}</h3>
                      <ul className="mt-4 space-y-3 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {profile.outcomes[language].map((outcome) => (
                          <li key={outcome} className="list-disc pl-1 marker:text-blue-600">{outcome}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{content.fit as string}</h3>
                      <ul className="mt-4 space-y-3 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {profile.fit[language].map((signal) => (
                          <li key={signal} className="list-disc pl-1 marker:text-blue-600">{signal}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="md:col-span-2">
                      <a href={`mailto:${YOWSPARE_CONTACT_EMAIL}?subject=${subject}`} className={marketingPrimaryButton}>
                        {content.expressInterest as string}
                      </a>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      </section>

      <MarketingSection tone="tint">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] lg:items-start">
          <Reveal3D>
            <MarketingHeading title={content.candidateTitle as string} />
            <ul className="mt-6 space-y-4 text-base leading-7 text-slate-600 dark:text-slate-300">
              {(content.candidateItems as string[]).map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.5}>
                      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal3D>
          <Reveal3D delay={100} className="rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/50 dark:bg-amber-950/20">
            <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{content.safetyTitle as string}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">{content.safetyBody as string}</p>
            <Link href="/privacy" className="mt-5 inline-block text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400">
              {content.privacyAction as string}
            </Link>
          </Reveal3D>
        </div>
      </MarketingSection>

      <MarketingCtaPanel
        title={content.applyTitle as string}
        body={<p>{content.applyBody as string}</p>}
        actions={
          <>
            <a href={`mailto:${YOWSPARE_CONTACT_EMAIL}?subject=YowSpare%20talent%20network`} className={marketingPrimaryButton}>
              {content.applyAction as string}
            </a>
            <Link href="/contact" className={marketingSecondaryButton}>
              {content.contactAction as string}
            </Link>
          </>
        }
      />
    </div>
  );
}
