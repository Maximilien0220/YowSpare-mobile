import { kernelFetch, type KernelContext } from "@/kernel/kernelClient";
import { workspacesOf } from "./rules";
import type { LoginContext, LoginSession, TokenResponse, Workspace } from "./types";

/** Connexion par e-mail et mot de passe, avec les mêmes étapes que le site. */
const post = <T>(path: string, body: unknown, context: KernelContext = {}) =>
  kernelFetch<T>(path, { method: "POST", body, context, timeoutMs: 30_000 });

export const findWorkspaces = async (email: string, password: string) => {
  const found = await post<{ selectionToken?: string; contexts?: LoginContext[] } | null>("/api/auth/discover-contexts", {
    principal: email.trim().toLowerCase(),
    password,
  });
  return { selectionToken: found?.selectionToken ?? "", workspaces: workspacesOf(found?.contexts) };
};

export const openWorkspace = async (selectionToken: string, workspace: Workspace) => {
  const result = await post<{ selectedTenantId?: string; selectedOrganizationId?: string; session?: LoginSession } & LoginSession>(
    "/api/auth/select-context",
    { selectionToken, contextId: workspace.contextId, organizationId: workspace.organizationId },
  );
  return {
    session: result.session ?? (result as LoginSession),
    tenantId: result.selectedTenantId || workspace.tenantId,
    organizationId: result.selectedOrganizationId || workspace.organizationId,
  };
};

export const confirmCode = (mfaToken: string, code: string, context: KernelContext) =>
  post<LoginSession>("/api/auth/login/mfa/confirm", { mfaToken, code: code.trim() }, context);

export const refreshSession = async (refreshToken: string, context: KernelContext): Promise<TokenResponse> => {
  const next = await post<LoginSession>("/api/auth/refresh", { refreshToken }, context);
  return {
    access_token: next.accessToken ?? "",
    refresh_token: next.refreshToken,
    expires_in: next.accessExpiresInSeconds ?? next.expiresInSeconds,
  };
};

/** Un compte peut ne pas porter d'organisation dans sa session alors qu'il en possède une. */
export const firstOwnedOrganization = async (context: KernelContext) =>
  (await kernelFetch<{ id?: string }[] | null>("/api/organizations/my", { context }).catch(() => null))?.[0]?.id;
