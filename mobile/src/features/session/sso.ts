import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { APP_RETURN_URL, AUTH_URL, CALLBACK_PATH, CALLBACK_PORT, CLIENT_ID, REDIRECT_URI } from "@/config";
import { kernelFetch } from "@/kernel/kernelClient";
import { loopback } from "../../../modules/loopback";
import { authorizeUrl, readCallback, type AuthorizeOptions } from "./oauth";
import type { TokenResponse } from "./types";

const LOGIN_TIMEOUT_MS = 10 * 60_000;

const base64Url = (value: string) => value.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const randomToken = () => {
  const bytes = Crypto.getRandomBytes(32);
  return base64Url(btoa(String.fromCharCode(...bytes)));
};

const challengeOf = async (verifier: string) =>
  base64Url(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
      encoding: Crypto.CryptoEncoding.BASE64,
    }),
  );

export const isSsoAvailable = loopback !== null;

/**
 * Ouvre Yowyob One ID dans le navigateur du téléphone et échange le code reçu contre les jetons.
 * Renvoie null si la personne referme la page sans terminer.
 */
export async function requestTokens(options: AuthorizeOptions = {}): Promise<TokenResponse | null> {
  if (!loopback) throw new Error("SSO_UNAVAILABLE");
  const state = randomToken();
  const verifier = randomToken();
  const url = authorizeUrl(AUTH_URL, {
    ...options,
    clientId: CLIENT_ID,
    redirectUri: REDIRECT_URI,
    state,
    challenge: await challengeOf(verifier),
  });

  const callback = loopback.waitForCallback(CALLBACK_PORT, CALLBACK_PATH, APP_RETURN_URL, LOGIN_TIMEOUT_MS);
  let received: string | null = null;
  // L'attente est surveillée dès maintenant : la fermeture du navigateur la rejette.
  const settled = callback.then((target) => (received = target)).catch(() => null);
  try {
    await WebBrowser.openAuthSessionAsync(url, APP_RETURN_URL);
  } finally {
    loopback.stop();
  }
  await settled;
  if (!received) return null;

  const code = readCallback(received, state);
  return kernelFetch<TokenResponse>("/oauth2/token", {
    method: "POST",
    form: { grant_type: "authorization_code", client_id: CLIENT_ID, code, redirect_uri: REDIRECT_URI, code_verifier: verifier },
    context: {},
    timeoutMs: 30_000,
  });
}

export const refreshTokens = (refreshToken: string) =>
  kernelFetch<TokenResponse>("/oauth2/token", {
    method: "POST",
    form: { grant_type: "refresh_token", client_id: CLIENT_ID, refresh_token: refreshToken },
    context: {},
    timeoutMs: 30_000,
  });

export const openAccountSecurity = () => WebBrowser.openBrowserAsync(`${AUTH_URL}/compte`);
