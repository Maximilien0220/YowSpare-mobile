import { requireOptionalNativeModule } from "expo";

type LoopbackModule = {
  waitForCallback: (port: number, path: string, returnUrl: string, timeoutMs: number) => Promise<string>;
  stop: () => void;
};

/** null hors d'Android : la connexion n'y est pas disponible dans cette version. */
export const loopback = requireOptionalNativeModule<LoopbackModule>("Loopback");
