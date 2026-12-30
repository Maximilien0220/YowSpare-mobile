"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AuthenticationService } from "@/lib";
import { withAppBasePath } from "@/lib/basePath";
import { useT } from "@/components/i18n/useT";

export default function AcceptInvitationClient() {
  const token = useSearchParams().get("token") ?? "";
  const { lang } = useT();
  const fr = lang === "fr";
  const [pending, setPending] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  async function accept() {
    setPending(true);
    setError("");
    try {
      // The token grants membership only. Sign-in remains a separate authenticated flow.
      await AuthenticationService.acceptInvitation({ token });
      setAccepted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : fr
        ? "Impossible d’accepter cette invitation." : "Could not accept this invitation.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Image src={withAppBasePath("/icons/yowspare-pwa-v5-192.png")} alt="YowSpare" width={48} height={48} className="rounded-full" />
        <h1 className="mt-6 text-2xl font-semibold">{fr ? "Invitation à rejoindre une organisation" : "Organization invitation"}</h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          {accepted
            ? fr ? "Invitation acceptée. Connectez-vous avec votre compte Yowyob pour accéder à l’organisation."
              : "Invitation accepted. Sign in with your Yowyob account to access the organization."
            : fr ? "Acceptez l’invitation reçue pour rejoindre votre organisation."
              : "Accept the invitation you received to join your organization."}
        </p>
        {!token && <p role="alert" className="mt-4 text-sm text-red-600">{fr ? "Le lien ne contient aucun jeton d’invitation." : "The link has no invitation token."}</p>}
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        {accepted ? (
          <Link href="/signin" className="mt-6 block rounded-xl bg-black px-4 py-3 text-center text-white">{fr ? "Se connecter" : "Sign in"}</Link>
        ) : (
          <button onClick={accept} disabled={pending || !token} className="mt-6 w-full rounded-xl bg-black px-4 py-3 text-white disabled:opacity-40">
            {pending ? fr ? "Acceptation…" : "Accepting…" : fr ? "Accepter l’invitation" : "Accept invitation"}
          </button>
        )}
      </section>
    </main>
  );
}
