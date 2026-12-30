"use client";

import { useRef } from "react";

import MarketingBrowserFrame from "@/components/MarketingBrowserFrame";
import { LandingIcon } from "./LandingIcon";
import { Reveal3D, useTilt } from "./LandingMotion";

export default function LandingFeature({
  label,
  title,
  body,
  points,
  src,
  alt,
  reverse = false,
  glow = "from-blue-300/40 to-sky-200/40",
}: {
  label: string;
  title: string;
  body: string;
  points: ReadonlyArray<string>;
  src: string;
  alt: string;
  reverse?: boolean;
  glow?: string;
}) {
  const tiltRef = useRef<HTMLDivElement>(null);
  useTilt(tiltRef, 5);

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:items-center lg:gap-16">
      <Reveal3D className={reverse ? "lg:order-2" : ""}>
        <div className="relative [perspective:1400px]">
          <div
            aria-hidden="true"
            className={`absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br ${glow} opacity-70 blur-3xl`}
          />
          <div ref={tiltRef} className={`landing-feature-tilt ${reverse ? "[--base-ry:6deg]" : "[--base-ry:-6deg]"}`}>
            <MarketingBrowserFrame src={src} alt={alt} imageClassName="object-cover object-left sm:object-contain" />
          </div>
        </div>
      </Reveal3D>
      <Reveal3D className={reverse ? "lg:order-1" : ""} delay={120}>
        <h2 className="text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl dark:text-white">
          {label}
        </h2>
        <p className="mt-4 text-xl font-semibold leading-snug text-blue-700 sm:text-2xl dark:text-blue-400">{title}</p>
        <p className="mt-6 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8 dark:text-slate-300">{body}</p>
        <ul className="mt-8 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                <LandingIcon name="check" className="h-3 w-3" />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </Reveal3D>
    </div>
  );
}
