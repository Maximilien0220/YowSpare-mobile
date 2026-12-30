export type AuthorizeOptions = {
  prompt?: "login" | "create" | "select_account";
  organizationId?: string;
  agencyId?: string;
};

type AuthorizeRequest = AuthorizeOptions & {
  clientId: string;
  redirectUri: string;
  state: string;
  challenge: string;
};

export const authorizeUrl = (portal: string, request: AuthorizeRequest) => {
  const fields: Record<string, string | undefined> = {
    response_type: "code",
    client_id: request.clientId,
    redirect_uri: request.redirectUri,
    state: request.state,
    code_challenge: request.challenge,
    code_challenge_method: "S256",
    scope: "openid",
    prompt: request.prompt,
    organization_id: request.organizationId,
    agency_id: request.agencyId,
  };
  const search = Object.entries(fields)
    .filter((field): field is [string, string] => Boolean(field[1]))
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");
  return `${portal}/authorize?${search}`;
};

export class CallbackError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "CallbackError";
  }
}

/** Contrôle le retour du portail : le `state` doit être celui de la demande en cours. */
export const readCallback = (target: string, expectedState: string) => {
  const fields = new Map(
    (target.split("?")[1] ?? "")
      .split("&")
      .filter(Boolean)
      .map((pair) => {
        const [key = "", value = ""] = pair.split("=");
        return [key, decodeURIComponent(value.replace(/\+/g, " "))] as const;
      }),
  );
  if (fields.get("state") !== expectedState) throw new CallbackError("state_mismatch");
  const error = fields.get("error");
  if (error) throw new CallbackError(error);
  const code = fields.get("code");
  if (!code) throw new CallbackError("missing_code");
  return code;
};
