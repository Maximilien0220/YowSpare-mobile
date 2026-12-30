"use client";

import { useRef, type ReactNode } from "react";

import MarketingBrowserFrame from "@/components/MarketingBrowserFrame";
import { LandingIcon, type LandingIconName } from "./LandingIcon";
import { heroProgress, useScrollVar, useTilt } from "./LandingMotion";

export type HeroChip = {
  readonly icon: LandingIconName;
  readonly title: string;
  readonly meta: string;
};

// Floating notification chips around the product shot. Chips 3 and 4 only appear from md up.
const chipPlacement = [
  "left-2 -top-9 sm:-left-4 sm:top-[12%] lg:-left-8",
  "right-2 -bottom-10 sm:-right-4 sm:bottom-auto sm:top-[34%] lg:-right-8",
  "hidden md:block md:-left-4 md:bottom-[12%] lg:-left-10",
  "hidden md:block md:right-4 md:-bottom-8 lg:right-6",
];

const chipTone = [
  "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-blue-50 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300",
  "bg-teal-50 text-teal-600 dark:bg-teal-400/15 dark:text-teal-300",
  "bg-orange-50 text-orange-600 dark:bg-orange-400/15 dark:text-orange-300",
];

export default function LandingHero({
  titleLead,
  titleHighlight,
  body,
  actions,
  imageAlt,
  signals,
  chips,
}: {
  titleLead: string;
  titleHighlight: string;
  body: string;
  actions: ReactNode;
  imageAlt: string;
  signals: ReadonlyArray<string>;
  chips: ReadonlyArray<HeroChip>;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  useScrollVar(stageRef, "--hero-p", heroProgress);
  useTilt(tiltRef, 4);

  return (
    <header className="relative isolate overflow-hidden border-b border-slate-200 bg-[#f6f9fc] text-slate-950 dark:border-slate-800 dark:bg-slate-950 dark:text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-18rem] h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-blue-200/60 blur-[120px] dark:bg-blue-600/25" />
        <div className="absolute right-[-12rem] top-64 h-[24rem] w-[24rem] rounded-full bg-sky-200/50 blur-[110px] dark:bg-teal-500/15" />
        <div className="landing-grid-floor" />
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-24 pt-16 sm:pt-20 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="landing-intro mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-[4rem]">
            {titleLead} {titleHighlight}
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8 dark:text-slate-300">
            {body}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
        </div>

        <div ref={stageRef} className="relative mx-auto mt-16 max-w-6xl [perspective:1800px] lg:mt-20">
          <div ref={tiltRef} className="landing-hero-tilt relative [transform-style:preserve-3d]">
            <div
              aria-hidden="true"
              className="absolute -inset-x-8 -bottom-12 top-16 -z-10 rounded-[2rem] bg-gradient-to-b from-blue-300/40 via-blue-200/20 to-transparent blur-3xl dark:from-blue-500/30 dark:via-blue-500/10"
            />
            <MarketingBrowserFrame
              src="/images/marketing/dashboard.png"
              alt={imageAlt}
              priority
              className="shadow-[0_50px_120px_-30px_rgba(37,99,235,0.35)]"
            />

            {chips.map((chip, index) => (
              <div
                key={chip.title}
                aria-hidden="true"
                className={`absolute z-10 ${chipPlacement[index % chipPlacement.length]} [transform:translateZ(90px)]`}
              >
                <div
                  className="landing-float w-max max-w-[15rem] rounded-xl border border-slate-200 bg-white/95 px-3.5 py-3 text-left shadow-[0_20px_50px_-12px_rgba(15,23,42,0.25)] backdrop-blur sm:px-4 dark:border-slate-700 dark:bg-slate-900/90"
                  style={{ animationDelay: `${index * -1.8}s` }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${chipTone[index % chipTone.length]}`}
                    >
                      <LandingIcon name={chip.icon} className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-950 dark:text-white">{chip.title}</span>
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{chip.meta}</span>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-16 flex max-w-4xl flex-wrap justify-center gap-x-7 gap-y-3 text-xs font-semibold text-slate-600 sm:text-sm dark:text-slate-300">
          {signals.map((signal) => (
            <span key={signal} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
              {signal}
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}
