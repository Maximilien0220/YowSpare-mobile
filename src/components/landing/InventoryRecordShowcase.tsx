"use client";

import { useRef, type CSSProperties } from "react";

import { LandingIcon, type LandingIconName } from "./LandingIcon";
import { Reveal3D, centerProgress, useScrollVar, useTilt } from "./LandingMotion";

export type RecordLayer = {
  readonly icon: LandingIconName;
  readonly label: string;
  readonly value: string;
  readonly detail: string;
};

export type RecordSummary = {
  readonly kicker: string;
  readonly verified: string;
  readonly product: string;
  readonly reference: string;
  readonly quantity: string;
  readonly unit: string;
  readonly location: string;
  readonly footnote: string;
};

export type ProofPoint = { readonly title: string; readonly body: string };

/**
 * Where each fact flies to once the record is "exploded" (desktop only):
 * [x px, y px, z px, rotateY deg]. Order follows the story clockwise from top-left.
 */
const explodedPositions: ReadonlyArray<readonly [number, number, number, number]> = [
  [-400, -175, 40, 10],
  [0, -285, -40, 0],
  [400, -175, 40, -10],
  [400, 165, 80, -10],
  [0, 255, -20, 0],
  [-400, 165, 80, 10],
];

const layerTone = [
  "bg-blue-50 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300",
  "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-orange-50 text-orange-600 dark:bg-orange-400/15 dark:text-orange-300",
  "bg-teal-50 text-teal-600 dark:bg-teal-400/15 dark:text-teal-300",
  "bg-violet-50 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300",
  "bg-sky-50 text-sky-600 dark:bg-sky-400/15 dark:text-sky-300",
];

export default function InventoryRecordShowcase({
  label,
  titleLead,
  titleHighlight,
  body,
  record,
  layers,
  proofPoints,
}: {
  label: string;
  titleLead: string;
  titleHighlight: string;
  body: string;
  record: RecordSummary;
  layers: ReadonlyArray<RecordLayer>;
  proofPoints: ReadonlyArray<ProofPoint>;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  useScrollVar(stageRef, "--record-p", centerProgress);
  useTilt(tiltRef, 5);

  return (
    <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
      <Reveal3D className="mx-auto max-w-4xl text-center">
        <h2 className="text-4xl font-bold leading-[1.05] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl dark:text-white">
          {label}
        </h2>
        <p className="mt-4 text-xl font-semibold leading-snug text-slate-950 sm:text-2xl dark:text-white">
          {titleLead} {titleHighlight}
        </p>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">{body}</p>
      </Reveal3D>

      {/* Desktop: the record explodes into its six facts as it scrolls to the centre. */}
      <div
        ref={stageRef}
        data-testid="inventory-record-stage"
        className="relative mt-16 hidden h-[640px] [--spread:0.78] [perspective:1600px] lg:block xl:[--spread:1]"
      >
        <div ref={tiltRef} className="record-stage absolute inset-0 [transform-style:preserve-3d]">
          <div
            aria-hidden="true"
            className="record-orbit absolute left-1/2 top-1/2 h-[540px] w-[900px] rounded-[50%] border border-dashed border-blue-300/70 dark:border-white/15"
          />
          <div
            aria-hidden="true"
            className="record-orbit absolute left-1/2 top-1/2 h-[360px] w-[600px] rounded-[50%] border border-blue-200 dark:border-blue-400/20"
          />

          {layers.map((layer, index) => {
            const [x, y, z, rotateY] = explodedPositions[index % explodedPositions.length];
            return (
              <div
                key={layer.label}
                className="record-layer absolute left-1/2 top-1/2"
                style={
                  {
                    "--tx": `${x}px`,
                    "--ty": `${y}px`,
                    "--tz": `${z}px`,
                    "--ry": `${rotateY}deg`,
                  } as CSSProperties
                }
              >
                <LayerCard layer={layer} tone={layerTone[index % layerTone.length]} className="w-64" />
              </div>
            );
          })}

          <div className="absolute left-1/2 top-1/2 [transform:translate(-50%,-50%)_translateZ(90px)]">
            <div className="landing-float">
              <RecordCard record={record} className="w-80" />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile and tablet: the same story as a vertical timeline that flips in. */}
      <div className="mx-auto mt-14 max-w-md lg:hidden">
        <Reveal3D>
          <RecordCard record={record} className="w-full" />
        </Reveal3D>
        <ol className="relative mt-8 space-y-4 pl-8 before:absolute before:bottom-6 before:left-[11px] before:top-6 before:w-px before:bg-gradient-to-b before:from-blue-400 before:via-sky-300 before:to-transparent">
          {layers.map((layer, index) => (
            <Reveal3D as="li" key={layer.label} delay={index * 70} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[26px] top-6 h-3 w-3 rounded-full bg-blue-600 ring-4 ring-blue-100 dark:bg-blue-400 dark:ring-blue-400/20"
              />
              <LayerCard layer={layer} tone={layerTone[index % layerTone.length]} className="w-full" />
            </Reveal3D>
          ))}
        </ol>
      </div>

      <Reveal3D className="mt-20 grid gap-px overflow-hidden rounded-2xl border border-blue-100 bg-blue-100 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800 lg:mt-12 lg:grid-cols-4">
        {proofPoints.map((point) => (
          <div key={point.title} className="bg-white p-6 sm:p-7 dark:bg-slate-950">
            <p className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl dark:text-white">{point.title}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{point.body}</p>
          </div>
        ))}
      </Reveal3D>
    </div>
  );
}

function RecordCard({ record, className }: { record: RecordSummary; className: string }) {
  return (
    <div
      className={`${className} rounded-3xl bg-gradient-to-br from-blue-500 via-blue-200 to-sky-400 p-px shadow-[0_40px_100px_-24px_rgba(37,99,235,0.45)] dark:from-blue-400/70 dark:via-white/10 dark:to-teal-400/60`}
    >
      <div className="rounded-[calc(1.5rem-1px)] bg-white p-6 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">{record.kicker}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            <LandingIcon name="check" className="h-3.5 w-3.5" />
            {record.verified}
          </span>
        </div>
        <p className="mt-5 text-lg font-semibold text-slate-950 dark:text-white">{record.product}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">{record.reference}</p>
        <div className="mt-5 flex items-end gap-2">
          <span className="text-6xl font-bold leading-none tracking-tight text-blue-700 dark:text-white">{record.quantity}</span>
          <span className="pb-1.5 text-sm text-slate-500 dark:text-slate-400">{record.unit}</span>
        </div>
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-sm text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
          <LandingIcon name="locate" className="h-4 w-4 text-blue-600 dark:text-sky-300" />
          {record.location}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">{record.footnote}</p>
      </div>
    </div>
  );
}

function LayerCard({ layer, tone, className }: { layer: RecordLayer; tone: string; className: string }) {
  return (
    <div
      className={`${className} rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.25)] dark:border-white/10 dark:bg-slate-900/90`}
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <LandingIcon name={layer.icon} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{layer.label}</p>
          <p className="mt-1 truncate font-semibold text-slate-950 dark:text-white">{layer.value}</p>
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">{layer.detail}</p>
        </div>
      </div>
    </div>
  );
}
