export interface ApiServerListenConfiguration {
  readonly host: string;
  readonly port: number;
}

/**
 * Local runs stay loopback-only by default. A container or deployment must opt
 * into its network binding explicitly with HOST=0.0.0.0.
 */
export function resolveApiServerListenConfiguration(
  environment: NodeJS.ProcessEnv,
): ApiServerListenConfiguration {
  const host = environment.HOST?.trim() || "127.0.0.1";
  const port = Number(environment.PORT ?? 3000);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be a whole number from 1 to 65535.");
  }
  return { host, port };
}
