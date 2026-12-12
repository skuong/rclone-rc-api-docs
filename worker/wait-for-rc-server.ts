import { RC_SERVER_ORIGIN, STARTUP_TIMEOUT_MS } from "./playground-config";

const RETRY_DELAY_MS = 250;
const ATTEMPT_TIMEOUT_MS = 1000;

/**
 * Calls rc/noop until the RC server answers. The container's start script
 * opens the RC port only after the sample files are in place, so an answer
 * means every remote is ready.
 */
export async function waitForRcServer(rcServer: Fetcher): Promise<void> {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      const response = await rcServer.fetch(`${RC_SERVER_ORIGIN}/rc/noop`, {
        method: "POST",
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      await response.body?.cancel();
      if (response.ok) return;
      lastError = new Error(`rc/noop answered with status ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await scheduler.wait(RETRY_DELAY_MS);
  }
  throw new Error("The rclone RC server did not start in time", {
    cause: lastError,
  });
}
