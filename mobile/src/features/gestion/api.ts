import { useQuery } from "@tanstack/react-query";
import { codeFrom } from "@/features/catalog/rules";
import { useProfile } from "@/features/session/useProfile";
import { useProducts } from "@/features/stock/api";
import { mapConcurrent } from "@/features/stock/concurrency";
import { kernelFetch, KernelApiError, query } from "@/kernel/kernelClient";
import type { MovementRow } from "./rules";

const enc = encodeURIComponent;
const send = <T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) => kernelFetch<T>(path, { method, body, timeoutMs: 30_000 });

/** Lecture d'une liste du noyau, rangée par organisation dans le cache. */
const useRows = <T>(key: string, path: (organizationId: string) => string) => {
  const { organization } = useProfile();
  return useQuery({
    queryKey: [key, organization.id],
    queryFn: async () => (await kernelFetch<T[] | null>(path(organization.id))) ?? [],
  });
};

const organizationPath = (id: string) => `/api/organizations/${enc(id)}`;

export type AgencyRecord = {
  id: string;
  code?: string;
  name?: string;
  shortName?: string;
  location?: string;
  city?: string;
  agencyType?: string;
  isHeadquarter?: boolean;
  active?: boolean;
};

export const useAgencies = () => useRows<AgencyRecord>("agencies", (id) => `${organizationPath(id)}/agencies`);

export const saveAgency = (organizationId: string, fields: Partial<AgencyRecord>, known?: AgencyRecord) => {
  const code = known?.code || `${codeFrom(fields.name ?? "", 24) || "AGENCE"}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return known
    ? send<AgencyRecord>("PATCH", `${organizationPath(organizationId)}/agencies/${enc(known.id)}`, { ...known, ...fields, code })
    : send<AgencyRecord>("POST", `${organizationPath(organizationId)}/agencies`, { active: true, ...fields, shortName: fields.name, code });
};

export type DepartmentRecord = { id: string; agencyId?: string; code?: string; name?: string; active?: boolean };
export type DepartmentMember = { userId: string; userName?: string; userEmail?: string };

const departmentPath = (id: string) => `/api/spare/departments/${enc(id)}`;
export const useAllDepartments = () => useRows<DepartmentRecord>("allDepartments", () => "/api/spare/departments");
export const createDepartment = (body: { agencyId: string; code: string; name: string; active: boolean }) => send("POST", "/api/spare/departments", body);
export const updateDepartment = (id: string, body: { name: string; active: boolean }) => send("PATCH", departmentPath(id), body);
export const deleteDepartment = (id: string) => send("DELETE", departmentPath(id));
export const useDepartmentMembers = (id: string) =>
  useQuery({ queryKey: ["departmentMembers", id], enabled: Boolean(id), queryFn: async () => (await kernelFetch<DepartmentMember[] | null>(`${departmentPath(id)}/members`)) ?? [] });
export const addDepartmentMember = (id: string, userId: string) => send("POST", `${departmentPath(id)}/members`, { userId });
export const removeDepartmentMember = (id: string, userId: string) => send("DELETE", `${departmentPath(id)}/members/${enc(userId)}`);

export type Employee = {
  id: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  roleId?: string;
  roleName?: string;
  agencyId?: string;
  agencyName?: string;
  status?: string;
  joinedAt?: string;
};

export const useEmployees = () => useRows<Employee>("employees", (organizationId) => `/api/employees${query({ organizationId })}`);
export const inviteEmployee = (organizationId: string, body: { firstName: string; lastName: string; email: string; password: string; roleId: string; agencyId: string }) =>
  send("POST", `/api/employees/invite${query({ organizationId })}`, body);
export const removeEmployee = (id: string) => send("DELETE", `/api/employees/${enc(id)}`);

export type Role = { id: string; code?: string; name?: string; permissions?: string[] };
export type Permission = { code: string; name?: string; description?: string; module?: string; system?: boolean; assignable?: boolean; deprecated?: boolean };

export const useRoles = () => useRows<Role>("roles", () => "/api/employees/roles");
export const usePermissions = () => useRows<Permission>("permissions", () => "/api/administration/permissions");

export async function saveRole(input: { code: string; name: string; permissions: string[] }, known?: Role) {
  const path = "/api/administration/roles";
  if (!known) return send("POST", path, { ...input, scopeType: "ORGANIZATION" });
  await send("PATCH", `${path}/${enc(known.id)}`, { name: input.name });
  return send("PUT", `${path}/${enc(known.id)}/permissions`, { permissions: input.permissions });
}
export const deleteRole = (id: string) => send("DELETE", `/api/administration/roles/${enc(id)}`);

export type OrganizationRecord = Record<string, unknown> & { id: string };
export const useOrganization = () => {
  const { organization } = useProfile();
  return useQuery({ queryKey: ["organization", organization.id], queryFn: () => kernelFetch<OrganizationRecord>(organizationPath(organization.id)) });
};

/** Le noyau attend la fiche entière : ce que l'écran ne montre pas est renvoyé tel quel. */
export const saveOrganization = (known: OrganizationRecord, changes: Record<string, unknown>) => {
  const kept = Object.fromEntries(
    [
      "code", "service", "isIndividualBusiness", "email", "shortName", "longName", "description", "logoUri", "logoId", "websiteUrl",
      "socialNetwork", "businessRegistrationNumber", "taxNumber", "capitalShare", "ceoName", "yearFounded", "keywords",
      "numberOfEmployees", "legalForm", "isActive", "status",
    ].map((key) => [key, known[key]]),
  );
  return send<OrganizationRecord>("PATCH", organizationPath(known.id), {
    ...kept,
    service: known.service || known.organizationType,
    isIndividualBusiness: known.isIndividualBusiness ?? false,
    shortName: known.shortName || known.displayName,
    longName: known.longName || known.legalName,
    keywords: known.keywords ?? [],
    isActive: known.isActive ?? true,
    ...changes,
  });
};
export const transferOrganization = (id: string, newOwnerId: string) => send("POST", `${organizationPath(id)}/transfer/${enc(newOwnerId)}`);

export type BusinessSettings = Record<string, string | number | boolean | null | undefined>;
const SETTINGS = ["/api/settings/global", "/api/general-options/api/settings/global"];

/** L'adresse des réglages a changé d'une version du noyau à l'autre : on essaie l'ancienne si la nouvelle manque. */
const onSettings = async (method: "GET" | "PUT", body?: unknown) => {
  try {
    return await kernelFetch<BusinessSettings | null>(SETTINGS[0]!, { method, body });
  } catch (error) {
    if (!(error instanceof KernelApiError) || error.status !== 404) throw error;
    return kernelFetch<BusinessSettings | null>(SETTINGS[1]!, { method, body });
  }
};
export const useBusinessSettings = () => {
  const { organization } = useProfile();
  return useQuery({ queryKey: ["settings", organization.id], queryFn: async () => (await onSettings("GET")) ?? {} });
};
export const saveBusinessSettings = (body: BusinessSettings) => onSettings("PUT", body);

export const useActor = () =>
  useQuery({
    queryKey: ["actor"],
    queryFn: () =>
      kernelFetch<Record<string, string | undefined> | null>("/api/actors/me").catch((error: unknown) => {
        if (error instanceof KernelApiError && error.status === 404) return null;
        throw error;
      }),
  });
export const saveActor = (body: Record<string, string | undefined>, exists: boolean) =>
  send(exists ? "PUT" : "POST", exists ? "/api/actors/me" : "/api/actors/onboarding", body);

export type WorkflowRequest = { id: string; type?: string; status?: string; requestedBy?: string; payloadJson?: string; createdAt?: string };
export const useWorkflowRequests = () => useRows<WorkflowRequest>("workflow", () => `/api/spare/workflow/requests${query({ status: "PENDING" })}`);
export const decideWorkflow = (id: string, decision: "approve" | "reject") => send("POST", `/api/spare/workflow/requests/${enc(id)}/${decision}`);

/** Tous les mouvements de l'agence. Le noyau ne les donne que pièce par pièce. */
export const useAgencyMovements = (wanted = true) => {
  const { organization, agencyId } = useProfile();
  const products = useProducts().data;
  return useQuery({
    queryKey: ["movements", organization.id, agencyId, "toutes"],
    enabled: wanted && products !== undefined,
    queryFn: async () => {
      const groups = await mapConcurrent(products ?? [], 5, async (product) =>
        ((await kernelFetch<MovementRow[] | null>(`/api/inventory/movements${query({ organizationId: organization.id, agencyId, productId: product.id })}`)) ?? []).map(
          (movement) => ({ ...movement, productId: product.id }),
        ),
      );
      return groups.flat().sort((a, b) => (b.occurredAt ?? "").localeCompare(a.occurredAt ?? ""));
    },
  });
};
