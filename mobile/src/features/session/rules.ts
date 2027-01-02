import type { Agency, LoginContext, LoginSession, TokenResponse, Workspace } from "./types";

/** L'agence du jeton prime. Sinon le siège, sinon la première agence ouverte. */
export const pickAgency = (agencies: Agency[], fromToken?: string | null) =>
  (agencies.find((agency) => agency.id === fromToken) ??
    agencies.find((agency) => agency.headquarter) ??
    agencies[0])?.id;

type Claims = { permissions?: unknown; roles?: unknown; authorities?: unknown; exp?: number };

export const OWNER = "ORGANIZATION_OWNER";

/** Le propriétaire a tous les droits, même si son jeton ne les énumère pas. Même règle que sur le site. */
export const isOwner = (user?: { actorId?: string } | null, organization?: { businessActorId?: string } | null) =>
  Boolean(user?.actorId) && user!.actorId!.toLowerCase() === organization?.businessActorId?.toLowerCase();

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
 * Sans droits détaillés, par exemple quand seul un rôle est connu, l'action reste visible et le noyau tranche.
 */
export const can = (permissions: string[], wanted: string) => {
  const names = permissions.map((permission) => permission.split("#", 1)[0]!.trim().toUpperCase());
  if (!names.some((name) => name.includes(":"))) return true;
  if (names.some((name) => /(^|[_: ])(ADMIN|OWNER)$/.test(name))) return true;
  const target = wanted.toUpperCase();
  // Comme sur le site, pouvoir modifier suppose de pouvoir lire.
  return names.includes(target) || names.includes(target.replace(/:READ$/, ":WRITE"));
};

/** Un compte peut avoir plusieurs espaces, et un espace plusieurs organisations : on les met à plat. */
export const workspacesOf = (contexts: LoginContext[] = []): Workspace[] =>
  contexts.flatMap(({ contextId, tenantId, organizations }) => {
    if (!contextId || !tenantId) return [];
    const fallback = tenantId.slice(0, 8);
    if (!organizations?.length) return [{ contextId, tenantId, name: fallback }];
    return organizations.map((organization) => ({
      contextId,
      tenantId,
      organizationId: organization.organizationId,
      name:
        organization.displayName ||
        organization.shortName ||
        organization.longName ||
        organization.legalName ||
        organization.organizationCode ||
        fallback,
    }));
  });

/** Ramène la réponse de connexion du noyau à la forme des jetons OAuth, utilisée partout ailleurs. */
export const grantOf = (session: LoginSession, tenantId?: string, organizationId?: string): TokenResponse | null => {
  const accessToken = session.accessToken || session.sessionToken || session.sharedSession?.token;
  if (!accessToken) return null;
  return {
    access_token: accessToken,
    refresh_token: session.refreshToken,
    expires_in: session.accessExpiresInSeconds ?? session.expiresInSeconds,
    tenant_id: tenantId || session.tenantId,
    organization_id: organizationId || session.organizations?.[0]?.organizationId,
    user_id: session.id,
  };
};

/** La plateforme impose la double vérification aux administrateurs, comme le fait le site. */
export const mustEnableMfa = (session: LoginSession) =>
  session.mfaEnabled === false &&
  (session.authorities ?? []).some((authority) =>
    /^(ROLE_)?(SYSTEM|TENANT|GENERAL|IAM)_ADMIN$|:ADMIN$/.test(authority.split("#", 1)[0]!.trim().toUpperCase()),
  );
