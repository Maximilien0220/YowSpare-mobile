import type { Agency } from "./types";

/** L'agence du jeton prime. Sinon le siège, sinon la première agence ouverte. */
export const pickAgency = (agencies: Agency[], fromToken?: string | null) =>
  (agencies.find((agency) => agency.id === fromToken) ??
    agencies.find((agency) => agency.headquarter) ??
    agencies[0])?.id;

type Claims = { permissions?: unknown; roles?: unknown; authorities?: unknown; exp?: number };

/** Lecture seule : la signature est vérifiée par le noyau, l'application n'en tire que l'affichage. */
export const readClaims = (token: string): Claims => {
  try {
    const part = (token.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, "="))) as Claims;
  } catch {
    return {};
  }
};

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

export const permissionsOf = (token: string) => {
  const claims = readClaims(token);
  return [...new Set([...strings(claims.permissions), ...strings(claims.authorities), ...strings(claims.roles)])];
};

/**
 * Masque une action quand le jeton prouve que la personne n'en a pas le droit.
 * Sans liste de droits dans le jeton, l'action reste visible et le noyau tranche.
 */
export const can = (permissions: string[], wanted: string) => {
  if (!permissions.length) return true;
  const names = permissions.map((permission) => permission.split("#", 1)[0]!.trim().toUpperCase());
  const target = wanted.toUpperCase();
  return names.some((name) => /ADMIN|OWNER/.test(name)) || names.includes(target);
};
