import type { Env } from "./env";
import type { Visitor } from "./visitor";

/**
 * Checks the per-IP limits from wrangler.toml. A visitor without a cookie
 * also counts against the new-playground limit, because each new visitor
 * starts a container. Returns why the request is refused, or undefined.
 */
export async function findRateLimitRejection(
  request: Request,
  visitor: Visitor,
  env: Env,
): Promise<string | undefined> {
  const key = request.headers.get("CF-Connecting-IP") ?? "unknown";

  const requests = await env.REQUEST_RATE_LIMITER.limit({ key });
  if (!requests.success) {
    return "Too many requests. Wait a minute and try again.";
  }
  if (!visitor.isNew) return undefined;

  const newPlaygrounds = await env.NEW_PLAYGROUND_RATE_LIMITER.limit({ key });
  if (!newPlaygrounds.success) {
    return "Too many new playgrounds from your network. Turn cookies on for this site, or wait a minute.";
  }
  return undefined;
}
