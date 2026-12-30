const trimSlash = (value: string) => value.replace(/\/+$/, "");

/** Noyau Yowyob, appelé directement avec le jeton de la personne connectée. */
export const KERNEL_URL = trimSlash(process.env.EXPO_PUBLIC_KERNEL_URL || "https://kernel-core.yowyob.com");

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
