import type { ReactNode } from "react";

import { Reveal3D } from "@/components/landing/LandingMotion";

/** Shared button styles for every marketing page. */
export const marketingPrimaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-md bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(37,99,235,0.7)] transition hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
export const marketingSecondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:border-blue-500 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

type Tone = "white" | "tint";

const toneClass: Record<Tone, string> = {
  white: "bg-white dark:bg-slate-950",
  tint: "border-y border-blue-100/70 bg-[#f6f9fc] dark:border-slate-800 dark:bg-slate-900/40",
};

/**
 * Section heading following the site hierarchy: the topic is the large heading,
 * the statement underneath is a smaller blue subtitle, then an optional intro paragraph.
 */
export function MarketingHeading({
  title,
  subtitle,
  intro,
  align = "left",
  as: Heading = "h2",
}: {
  title: string;
  subtitle?: string;
  intro?: ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2" | "h3";
}) {
  const centered = align === "center";
  return (
    <div className={centered ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <Heading className="text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl dark:text-white">
        {title}
      </Heading>
      {subtitle ? (
        <p className="mt-3 text-lg font-semibold leading-snug text-blue-700 sm:text-xl dark:text-blue-400">{subtitle}</p>
      ) : null}
      {intro ? (
        <div className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">{intro}</div>
      ) : null}
    </div>
  );
}

export default function MarketingSection({
  id,
  tone = "white",
  title,
  subtitle,
  intro,
  align = "left",
  children,
  className = "",
}: {
  id?: string;
  tone?: Tone;
  title?: string;
  subtitle?: string;
  intro?: ReactNode;
  align?: "left" | "center";
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`${toneClass[tone]} ${className}`}>
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        {title ? (
          <Reveal3D>
            <MarketingHeading title={title} subtitle={subtitle} intro={intro} align={align} />
          </Reveal3D>
        ) : null}
        {children ? <div className={title ? "mt-12" : ""}>{children}</div> : null}
      </div>
    </section>
  );
}

/** Light-blue closing panel, identical in spirit to the landing page's final call to action. */
export function MarketingCtaPanel({
  title,
  subtitle,
  body,
  actions,
}: {
  title: string;
  subtitle?: string;
  body?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <section className="bg-white px-4 py-20 sm:px-6 lg:px-8 lg:py-24 dark:bg-slate-950">
      <Reveal3D className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl border border-blue-100 bg-[#f6f9fc] px-6 py-16 text-center shadow-[0_40px_120px_-50px_rgba(37,99,235,0.45)] sm:px-12 lg:py-20 dark:border-slate-800 dark:bg-slate-900">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-12rem] h-[30rem] w-[40rem] -translate-x-1/2 rounded-full bg-blue-200/70 blur-[120px] dark:bg-blue-600/30" />
          <div className="landing-grid-floor" />
        </div>
        <h2 className="mx-auto max-w-3xl text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {title}
        </h2>
        {subtitle ? (
          <p className="mx-auto mt-4 max-w-3xl text-lg font-semibold leading-snug text-blue-700 sm:text-xl dark:text-blue-400">
            {subtitle}
          </p>
        ) : null}
        {body ? (
          <div className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300">{body}</div>
        ) : null}
        <div className="mt-9 flex flex-wrap justify-center gap-3">{actions}</div>
      </Reveal3D>
    </section>
  );
}

/** A tidy white card used for principles, steps and similar grids. */
export function MarketingCard({
  index,
  title,
  children,
  delay = 0,
}: {
  index?: string;
  title: string;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <Reveal3D
      delay={delay}
      className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.35)] transition hover:-translate-y-1 hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900"
    >
      {index ? (
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
          {index}
        </span>
      ) : null}
      <h3 className={`${index ? "mt-5" : ""} text-lg font-semibold text-slate-950 dark:text-white`}>{title}</h3>
      <div className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{children}</div>
    </Reveal3D>
  );
}
