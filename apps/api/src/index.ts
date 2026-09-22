import { buildServer } from "./server.js";
import { resolveApiServerListenConfiguration } from "./server-listen-configuration.js";

const server = buildServer();
const { host, port } = resolveApiServerListenConfiguration(process.env);

try {
  await server.listen({ host, port });
} catch (error) {
  server.log.error(error);
  process.exitCode = 1;
}
