import { CLIENT_ID, KERNEL_URL } from "@/config";

export type KernelContext = {
  accessToken?: string | null;
  tenantId?: string | null;
  organizationId?: string | null;
  agencyId?: string | null;
};

export type KernelRequest = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Corps encodé en formulaire, attendu par /oauth2/token. */
  form?: Record<string, string>;
  /** Fichier à envoyer en plusieurs parties. */
  parts?: FormData;
  timeoutMs?: number;
  /** Remplace le contexte de session, par exemple pendant la connexion. */
  context?: KernelContext;
};

type Envelope<T> = { data?: T; message?: string; errorCode?: string; error?: string };

export type Transport = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string | FormData; signal: AbortSignal },
) => Promise<{ status: number; payload: unknown; retryAfter?: string | null }>;

type SessionBridge = {
  context: () => KernelContext;
  /** Renvoie le nouveau jeton, ou null si la session ne peut plus être prolongée. */
  refresh: () => Promise<string | null>;
  /** Prolonge à l'avance un jeton sur le point d'expirer. */
  ready: () => Promise<void>;
};

const DEFAULT_TIMEOUT_MS = 15_000;

/** Statut utilisé quand aucune réponse n'est parvenue : on ignore si le serveur a traité la demande. */
export const NO_RESPONSE = 0;

export class KernelApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    /** Délai demandé par le noyau quand le quota de requêtes est atteint. */
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "KernelApiError";
  }

  /** Vrai quand le serveur ne connaît pas encore cette adresse, à ne pas confondre avec un élément introuvable. */
  get isMissingRoute() {
    return /no static resource/i.test(this.message);
  }

  /** Vrai si la même demande peut aboutir plus tard sans être modifiée. */
  get isTransient() {
    return this.status === NO_RESPONSE || this.status === 408 || this.status === 429 || this.status >= 500;
  }
}

const parsed = (status: number, text: string, retryAfter: string | null) => {
  if (!text) return { status: status, payload: null, retryAfter };
  try {
    return { status: status, payload: JSON.parse(text), retryAfter };
  } catch {
    return { status: status, payload: text, retryAfter };
  }
};

/** Le fetch d'Expo ne sait pas lire un fichier du téléphone dans un formulaire, contrairement à XMLHttpRequest. */
const sendParts = (url: string, init: Parameters<Transport>[1]) =>
  new Promise<{ status: number; text: string }>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(init.method, url);
    Object.entries(init.headers).forEach(([name, value]) => request.setRequestHeader(name, value));
    request.onload = () => resolve({ status: request.status, text: request.responseText });
    request.onerror = () => reject(new Error("network"));
    init.signal.addEventListener("abort", () => {
      request.abort();
      reject(new Error("timeout"));
    });
    request.send(init.body as FormData);
  });

const networkTransport: Transport = async (url, init) => {
  if (init.body && typeof init.body !== "string") {
    const { status, text } = await sendParts(url, init);
    return parsed(status, text, null);
  }
  const response = await fetch(url, init as RequestInit);
  return parsed(response.status, await response.text(), response.headers.get("Retry-After"));
};

let transport: Transport = networkTransport;
let session: SessionBridge = { context: () => ({}), refresh: async () => null, ready: async () => undefined };

export const setTransport = (next: Transport | null) => {
  transport = next ?? networkTransport;
};

export const bindSession = (bridge: SessionBridge) => {
  session = bridge;
};

/**
 * Le noyau lit l'organisation et l'agence dans le jeton signé. Les en-têtes de contexte ne servent
 * que de repli, quand le jeton couvre toute l'organisation sans porter d'agence.
 */
export const contextHeaders = (context: KernelContext): Record<string, string> => {
  const headers: Record<string, string> = { "X-Client-Id": CLIENT_ID };
  if (context.accessToken) headers.Authorization = `Bearer ${context.accessToken}`;
  if (context.tenantId) headers["X-Tenant-Id"] = context.tenantId;
  if (context.organizationId) headers["X-Organization-Id"] = context.organizationId;
  if (context.agencyId) headers["X-Agency-Id"] = context.agencyId;
  return headers;
};

const isEnvelope = (payload: unknown): payload is Envelope<unknown> =>
  typeof payload === "object" && payload !== null && !Array.isArray(payload);

export const unwrap = <T>(payload: unknown): T =>
  (isEnvelope(payload) && "data" in payload ? payload.data : payload) as T;

const encodeForm = (fields: Record<string, string>) =>
  Object.entries(fields)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");

const retryDelay = (value?: string | null) => {
  if (!value) return undefined;
  const seconds = Number(value);
  const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(delay) ? Math.max(0, delay) : undefined;
};

const send = async (path: string, request: KernelRequest, context: KernelContext) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const headers: Record<string, string> = { Accept: "application/json", ...contextHeaders(context) };
  let body: string | FormData | undefined;
  if (request.parts) {
    // Le séparateur des parties est ajouté par le téléphone avec le type de contenu.
    body = request.parts;
  } else if (request.form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = encodeForm(request.form);
  } else if (request.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(request.body);
  }
  try {
    return await transport(`${KERNEL_URL}${path}`, {
      method: request.method ?? "GET",
      headers,
      body,
      signal: controller.signal,
    });
  } catch {
    throw new KernelApiError(NO_RESPONSE, "", controller.signal.aborted ? "TIMEOUT" : "UNREACHABLE");
  } finally {
    clearTimeout(timer);
  }
};

export async function kernelFetch<T>(path: string, request: KernelRequest = {}): Promise<T> {
  if (!request.context) await session.ready();
  const context = request.context ?? session.context();
  let response = await send(path, request, context);

  if (response.status === 401 && !request.context && context.accessToken) {
    const accessToken = await session.refresh();
    if (accessToken) response = await send(path, request, { ...session.context(), accessToken });
  }

  if (response.status < 200 || response.status >= 300) {
    const error = isEnvelope(response.payload) ? response.payload : {};
    throw new KernelApiError(
      response.status,
      error.message ?? "",
      error.errorCode ?? error.error,
      retryDelay(response.retryAfter),
    );
  }
  return unwrap<T>(response.payload);
}

/** Envoie un fichier du téléphone au noyau et renvoie son identifiant. */
export async function uploadFile(uri: string, name: string, type: string) {
  const parts = new FormData();
  parts.append("file", { uri, name, type } as unknown as Blob);
  const stored = await kernelFetch<{ id?: string } | null>("/api/files", { method: "POST", parts, timeoutMs: 60_000 });
  if (!stored?.id) throw new KernelApiError(500, "");
  return { id: stored.id };
}

export const query = (params: Record<string, string | number | undefined | null>) => {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return parts.length ? `?${parts.join("&")}` : "";
};

/** Une image du catalogue est soit un fichier du noyau, donné par son chemin, soit une adresse complète. */
export const fileUrl = (uri: string) => (uri.startsWith("/") ? `${KERNEL_URL}${uri}` : uri);

/** Les en-têtes de session ne partent qu'avec les images servies par le noyau. */
export const imageSource = (url: string) =>
  url.startsWith(`${KERNEL_URL}/`) ? { uri: url, headers: contextHeaders(session.context()) } : { uri: url };
