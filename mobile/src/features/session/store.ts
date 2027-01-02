import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { bindSession, kernelFetch, KernelApiError, setTransport, type KernelContext } from "@/kernel/kernelClient";
import { LOGIN_MODE } from "@/config";
import { clearTokens, readTokens, saveTokens, type StoredTokens } from "@/storage/authStorage";
import { confirmCode, findWorkspaces, firstOwnedOrganization, openWorkspace, refreshSession } from "./password";
import { grantOf, isOwner, mustEnableMfa, OWNER, permissionsOf, pickAgency, readClaims } from "./rules";
import { refreshTokens, requestTokens } from "./sso";
import type { AuthorizeOptions } from "./oauth";
import type { Agency, LoginSession, Organization, SwitchResponse, TokenResponse, User, WorkContext, Workspace } from "./types";

export type Profile = {
  user: User;
  tenantId?: string;
  organization: Organization;
  agencies: Agency[];
  agencyId: string;
  permissions: string[];
};

type SessionState = {
  status: "loading" | "signedOut" | "signedIn";
  demo: boolean;
  profile: Profile | null;
  /** Vrai quand le noyau a refusé de prolonger la session. */
  expired: boolean;
};

export class SessionError extends Error {
  constructor(public readonly reason: "organization" | "agency" | "mfa" | "session") {
    super(reason);
    this.name = "SessionError";
  }
}

const PROFILE_KEY = "yowspare.profile";
const ASK_PASSWORD_KEY = "yowspare.askPassword";
const REFRESH_MARGIN_MS = 30_000;

let tokens: StoredTokens | null = null;

export const useSession = create<SessionState>()(() => ({
  status: "loading",
  demo: false,
  profile: null,
  expired: false,
}));

export const currentContext = (): KernelContext => {
  const { profile } = useSession.getState();
  return {
    accessToken: tokens?.accessToken,
    tenantId: profile?.tenantId,
    organizationId: profile?.organization.id,
    agencyId: profile?.agencyId,
  };
};

const storedTokens = (accessToken: string, refreshToken?: string | null, seconds?: number): StoredTokens => {
  const exp = readClaims(accessToken).exp;
  return {
    accessToken,
    refreshToken: refreshToken ?? null,
    expiresAt: seconds ? Date.now() + seconds * 1000 : exp ? exp * 1000 : null,
  };
};

const saveProfile = async (profile: Profile) => {
  useSession.setState({ profile });
  if (!useSession.getState().demo) await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
};

const expire = async () => {
  tokens = null;
  await clearTokens();
  useSession.setState({ status: "signedOut", expired: true });
  return null;
};

let refreshing: Promise<string | null> | null = null;

/** Une seule prolongation à la fois : le jeton de renouvellement ne sert qu'une fois. */
const refresh = () => {
  refreshing ??= (async () => {
    if (!tokens?.refreshToken) return expire();
    try {
      const { tenantId, organizationId } = currentContext();
      const next =
        LOGIN_MODE === "sso"
          ? await refreshTokens(tokens.refreshToken)
          : await refreshSession(tokens.refreshToken, { tenantId, organizationId });
      if (!next.access_token) return expire();
      tokens = storedTokens(next.access_token, next.refresh_token ?? tokens.refreshToken, next.expires_in);
      // Enregistré avant tout nouvel appel : l'ancien jeton de renouvellement est déjà révoqué.
      await saveTokens(tokens);
      await followContext(next);
      return tokens.accessToken;
    } catch (error) {
      // Une coupure ne ferme pas la session : seul un refus explicite du noyau le fait.
      if (error instanceof KernelApiError && !error.isTransient) return expire();
      return null;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
};

/** Le périmètre revient à chaque prolongation, car il a pu changer depuis la connexion. */
const followContext = async (next: TokenResponse) => {
  const { profile } = useSession.getState();
  if (!profile) return;
  const granted = permissionsOf(next.access_token);
  const owner = profile.permissions.includes(OWNER) ? [OWNER] : [];
  const permissions = granted.length ? [...granted, ...owner] : profile.permissions;
  if (next.organization_id && next.organization_id !== profile.organization.id) {
    await saveProfile(await loadProfile(next));
  } else if (next.agency_id && next.agency_id !== profile.agencyId) {
    await saveProfile({ ...profile, permissions, agencyId: next.agency_id });
  } else {
    await saveProfile({ ...profile, permissions });
  }
};

bindSession({
  context: currentContext,
  refresh,
  ready: async () => {
    if (tokens?.refreshToken && tokens.expiresAt && tokens.expiresAt - Date.now() < REFRESH_MARGIN_MS) await refresh();
  },
});

type OrganizationResponse = {
  id: string;
  displayName?: string;
  shortName?: string;
  longName?: string;
  legalName?: string;
  code?: string;
  businessActorId?: string;
};

type AgencyResponse = { id: string; name?: string; shortName?: string; code?: string; isHeadquarter?: boolean; active?: boolean };

async function loadProfile(granted: TokenResponse): Promise<Profile> {
  const organizationId = granted.organization_id;
  if (!organizationId) throw new SessionError("organization");
  const context: KernelContext = { accessToken: granted.access_token, tenantId: granted.tenant_id, organizationId };

  // Le nom de la personne et celui de l'organisation sont utiles à l'écran, pas au fonctionnement.
  const optional = <T>(path: string) =>
    kernelFetch<T>(path, { context }).catch((error: unknown) => {
      if (error instanceof KernelApiError && (error.status === 403 || error.status === 404)) return null;
      throw error;
    });
  const base = `/api/organizations/${encodeURIComponent(organizationId)}`;
  const [user, organization, agencyRows] = await Promise.all([
    optional<User>("/api/users/me"),
    optional<OrganizationResponse>(base),
    kernelFetch<AgencyResponse[] | null>(`${base}/agencies`, { context }),
  ]);

  const agencies = (agencyRows ?? [])
    .filter((agency) => agency.active !== false)
    .map((agency) => ({
      id: agency.id,
      name: agency.shortName || agency.name || agency.code || agency.id.slice(0, 8),
      headquarter: agency.isHeadquarter,
    }));
  const agencyId = granted.agency_id ?? pickAgency(agencies);
  if (!agencyId) throw new SessionError("agency");

  return {
    user: user ?? { id: granted.user_id },
    tenantId: granted.tenant_id,
    organization: {
      id: organizationId,
      name:
        organization?.displayName || organization?.shortName || organization?.longName || organization?.legalName || organization?.code,
    },
    agencies,
    agencyId,
    permissions: [...permissionsOf(granted.access_token), ...(isOwner(user, organization) ? [OWNER] : [])],
  };
}

export async function restoreSession() {
  const [stored, rawProfile] = await Promise.all([readTokens(), AsyncStorage.getItem(PROFILE_KEY)]).catch(
    () => [null, null] as const,
  );
  if (stored && rawProfile) {
    tokens = stored;
    useSession.setState({ status: "signedIn", profile: JSON.parse(rawProfile) as Profile });
    return;
  }
  useSession.setState({ status: "signedOut" });
}

/** Renvoie faux si la personne a refermé la page de connexion. */
export async function signIn(options: AuthorizeOptions = {}): Promise<boolean> {
  // Après une déconnexion, la session du portail peut rester ouverte : on redemande alors l'identité.
  const askPassword = (await AsyncStorage.getItem(ASK_PASSWORD_KEY)) === "1";
  const granted = await requestTokens(askPassword && !options.prompt ? { ...options, prompt: "login" } : options);
  if (!granted) return false;

  await openSession(granted);
  return true;
}

async function openSession(granted: TokenResponse, authorities: string[] = []) {
  const profile = await loadProfile(granted);
  profile.permissions = [...new Set([...profile.permissions, ...authorities])];
  tokens = storedTokens(granted.access_token, granted.refresh_token, granted.expires_in);
  await saveTokens(tokens);
  await AsyncStorage.multiRemove([ASK_PASSWORD_KEY]);
  useSession.setState({ status: "signedIn", demo: false, expired: false });
  await saveProfile(profile);
}

export type PasswordStep =
  | { kind: "workspace"; selectionToken: string; workspaces: Workspace[] }
  | { kind: "code"; mfaToken: string; tenantId?: string; organizationId?: string }
  | { kind: "done" };

/** Première étape. Avec un seul espace de travail, il est ouvert sans poser de question. */
export async function signInWithPassword(email: string, password: string): Promise<PasswordStep> {
  const { selectionToken, workspaces } = await findWorkspaces(email, password);
  const [first] = workspaces;
  if (!selectionToken || !first) throw new SessionError("organization");
  return workspaces.length > 1 ? { kind: "workspace", selectionToken, workspaces } : chooseWorkspace(selectionToken, first);
}

export async function chooseWorkspace(selectionToken: string, workspace: Workspace): Promise<PasswordStep> {
  const { session, tenantId, organizationId } = await openWorkspace(selectionToken, workspace);
  if (session.nextStep === "CONFIRM_MFA" && session.mfaToken) {
    return { kind: "code", mfaToken: session.mfaToken, tenantId, organizationId };
  }
  return accept(session, tenantId, organizationId);
}

export const confirmSignIn = async (step: Extract<PasswordStep, { kind: "code" }>, code: string) =>
  accept(
    await confirmCode(step.mfaToken, code, { tenantId: step.tenantId, organizationId: step.organizationId }),
    step.tenantId,
    step.organizationId,
  );

async function accept(session: LoginSession, tenantId?: string, organizationId?: string): Promise<PasswordStep> {
  const granted = grantOf(session, tenantId, organizationId);
  if (!granted) throw new SessionError("session");
  if (mustEnableMfa(session)) throw new SessionError("mfa");
  granted.organization_id ??= await firstOwnedOrganization({ accessToken: granted.access_token, tenantId: granted.tenant_id });
  await openSession(granted, session.authorities);
  return { kind: "done" };
}

export const loadContexts = async () =>
  (await kernelFetch<{ contexts?: WorkContext[] }>("/api/auth/me/contexts")).contexts ?? [];

/**
 * Change d'organisation ou d'agence. Le contexte est inscrit dans le jeton signé : il faut donc
 * obtenir de nouveaux jetons, et pas seulement changer l'agence affichée.
 */
export async function switchContext(target: { tenantId?: string; organizationId: string; agencyId?: string }) {
  const { profile, demo } = useSession.getState();
  if (!profile) return;
  const sameOrganization = target.organizationId === profile.organization.id;
  if (demo) {
    if (sameOrganization && target.agencyId) await saveProfile({ ...profile, agencyId: target.agencyId });
    return;
  }

  let result: SwitchResponse;
  try {
    result = await kernelFetch<SwitchResponse>("/api/auth/switch-context", {
      method: "POST",
      body: {
        tenantId: target.tenantId ?? profile.tenantId,
        organizationId: target.organizationId,
        agencyId: target.agencyId ?? null,
      },
    });
  } catch (error) {
    // Noyau qui ne connaît pas encore cette route : l'en-tête d'agence suffit dans la même organisation.
    if (error instanceof KernelApiError && error.status === 404 && sameOrganization && target.agencyId) {
      await saveProfile({ ...profile, agencyId: target.agencyId });
      return;
    }
    throw error;
  }

  const accessToken = result.session?.accessToken;
  if ((result.nextStep || !accessToken) && LOGIN_MODE === "serveur") throw new SessionError("session");
  if (result.nextStep || !accessToken) {
    // Contexte d'administration : le portail demande lui-même le second facteur.
    await signIn({ prompt: "select_account", organizationId: target.organizationId, agencyId: target.agencyId });
    return;
  }
  const seconds = result.session?.accessExpiresInSeconds ?? result.session?.expiresInSeconds;
  tokens = storedTokens(accessToken, result.session?.refreshToken, seconds);
  await saveTokens(tokens);
  await saveProfile(
    await loadProfile({
      access_token: accessToken,
      tenant_id: result.selectedTenantId ?? target.tenantId ?? profile.tenantId,
      organization_id: result.selectedOrganizationId ?? target.organizationId,
      agency_id: result.selectedAgencyId ?? target.agencyId,
      user_id: profile.user.id,
    }),
  );
}

export async function openDemo() {
  const { demoTransport, demoProfile, resetDemo } = await import("@/features/demo/server");
  resetDemo();
  setTransport(demoTransport);
  tokens = null;
  useSession.setState({ status: "signedIn", demo: true, expired: false, profile: demoProfile });
}

export async function signOut() {
  const context = currentContext();
  const refreshToken = tokens?.refreshToken;
  if (useSession.getState().demo) {
    setTransport(null);
  } else {
    if (refreshToken) {
      // Le noyau révoque tout s'il est joignable. Le départ local n'en dépend pas.
      void kernelFetch("/api/auth/logout", { method: "POST", body: { refreshToken }, context, timeoutMs: 6_000 }).catch(
        () => undefined,
      );
    }
    await AsyncStorage.setItem(ASK_PASSWORD_KEY, "1");
  }
  tokens = null;
  // Le profil reste en mémoire le temps que les écrans se ferment. Il est effacé du téléphone juste après.
  useSession.setState({ status: "signedOut", demo: false, expired: false });
  await Promise.all([clearTokens(), AsyncStorage.removeItem(PROFILE_KEY)]);
}
