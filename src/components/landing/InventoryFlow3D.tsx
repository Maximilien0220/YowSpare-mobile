import type { CSSProperties } from "react";

import { LandingIcon, type LandingIconName } from "./LandingIcon";

export type FlowStep = {
  readonly number: string;
  readonly title: string;
  readonly detail: string;
  readonly icon: LandingIconName;
};

// One full loop of the travelling parcel, in seconds. Must match the CSS keyframes timing.
const CYCLE_SECONDS = 8;

/**
 * Five 3D tiles on a lit track. A parcel travels from Request to Locate and each tile
 * lights up as it passes (horizontal from md up, vertical on phones).
 */
export default function InventoryFlow3D({ steps }: { steps: ReadonlyArray<FlowStep> }) {
  const lastIndex = Math.max(steps.length - 1, 1);

  return (
    <div
      data-testid="inventory-flow-3d"
      className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-b from-white to-blue-50/60 px-6 py-10 shadow-[0_40px_100px_-40px_rgba(37,99,235,0.35)] dark:border-white/10 dark:from-white/[0.06] dark:to-white/[0.02] sm:px-10 sm:py-14"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(37,99,235,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(37,99,235,0.08)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />

      <ol className="relative grid gap-6 md:grid-cols-5 md:gap-4">
        {/* Horizontal track (md+) */}
        <span
          aria-hidden="true"
          className="absolute left-[10%] right-[10%] top-11 hidden h-px bg-gradient-to-r from-blue-200 via-blue-400 to-sky-200 md:block"
        />
        <span aria-hidden="true" className="flow-package flow-package-x absolute top-11 hidden md:block" />

        {/* Vertical track (phones) */}
        <span
          aria-hidden="true"
          className="absolute bottom-7 left-7 top-7 w-px bg-gradient-to-b from-blue-200 via-blue-400 to-sky-200 md:hidden"
        />
        <span aria-hidden="true" className="flow-package flow-package-y absolute left-7 md:hidden" />

        {steps.map((step, index) => (
          <li key={step.number} className="relative flex items-center gap-5 md:flex-col md:gap-0 md:text-center">
            <div className="relative shrink-0 [perspective:600px]">
              <div
                className="flow-tile relative flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-300/40 bg-gradient-to-br from-blue-500 to-blue-800 text-white shadow-[0_16px_30px_-8px_rgba(37,99,235,0.7)] md:h-[88px] md:w-[88px]"
                style={{ "--flow-delay": `${(index / lastIndex) * 0.8 * CYCLE_SECONDS}s` } as CSSProperties}
              >
                <span aria-hidden="true" className="flow-tile-glow absolute -inset-1 rounded-[1.1rem] md:-inset-1.5" />
                <span aria-hidden="true" className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/25 to-transparent" />
                <LandingIcon name={step.icon} className="relative h-6 w-6 md:h-8 md:w-8" />
              </div>
            </div>
            <div className="min-w-0 md:mt-6">
              <span className="text-xs font-bold tracking-[0.2em] text-orange-500 dark:text-orange-300">{step.number}</span>
              <p className="mt-1 text-lg font-bold tracking-tight text-slate-950 md:text-xl dark:text-white">{step.title}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
