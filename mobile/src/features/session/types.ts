export type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  tenant_id?: string;
  organization_id?: string;
  agency_id?: string;
  user_id?: string;
};

export type User = {
  id?: string;
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
};

export type Organization = {
  id: string;
  name?: string;
};

export type Agency = {
  id: string;
  name: string;
  headquarter?: boolean;
};

/** Une organisation de la personne, telle que la décrit GET /api/auth/me/contexts. */
export type WorkContext = {
  tenantId: string;
  organizationId: string;
  organizationName?: string;
  organizationCode?: string;
  agencies?: { agencyId: string; name?: string; code?: string; headquarter?: boolean }[];
  /** Faux quand l'organisation n'a pas souscrit au service qui ouvre l'application. */
  eligible?: boolean;
  reason?: string | null;
};

export type SwitchResponse = {
  nextStep?: string;
  selectedTenantId?: string;
  selectedOrganizationId?: string;
  selectedAgencyId?: string | null;
  session?: { accessToken?: string; refreshToken?: string; expiresInSeconds?: number; accessExpiresInSeconds?: number };
};
