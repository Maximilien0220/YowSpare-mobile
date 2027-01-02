const trimSlash = (value: string) => value.replace(/\/+$/, "");

/** Serveur de YowSpare, le même que celui du site. */
export const SERVER_URL = trimSlash(process.env.EXPO_PUBLIC_SERVER_URL || "https://spare.yowyob.com");

/** KSM, où se créent les comptes, les organisations et les abonnements. */
export const KSM_URL = "https://ksm.yowyob.com/espace";

/**
 * "serveur" : l'application passe par le serveur de YowSpare, qui ajoute lui-même sa clé.
 * "sso" : elle passe par Yowyob One ID et appelle le noyau directement. Ce mode demande que le client
 * public CLIENT_ID soit validé par un administrateur.
 */
export const LOGIN_MODE = process.env.EXPO_PUBLIC_LOGIN_MODE === "sso" ? "sso" : "serveur";

/** Adresse qui répond aux chemins /api du noyau, directement ou à travers le serveur de YowSpare. */
export const KERNEL_URL = trimSlash(
  process.env.EXPO_PUBLIC_KERNEL_URL ||
    (LOGIN_MODE === "sso" ? "https://kernel-core.yowyob.com" : `${SERVER_URL}/api/kernel`),
);

/** Portail Yowyob One ID : connexion, création de compte et sécurité du compte. */
export const AUTH_URL = trimSlash(process.env.EXPO_PUBLIC_AUTH_URL || "https://auth.yowyob.com");

/**
 * Identifiant de l'application cliente publique déclarée dans DevStarter.
 * Ce n'est pas un secret. Aucune clé ne doit être ajoutée ici : le noyau refuse une application
 * publique qui en présente une.
 */
export const CLIENT_ID = process.env.EXPO_PUBLIC_KERNEL_CLIENT_ID || "yowspare-mobile";

/** Adresse de retour, à déclarer à l'identique dans DevStarter. */
export const CALLBACK_PORT = 43117;
export const CALLBACK_PATH = "/callback";
export const REDIRECT_URI = `http://127.0.0.1:${CALLBACK_PORT}${CALLBACK_PATH}`;

export const APP_RETURN_URL = "yowspare://connexion";
