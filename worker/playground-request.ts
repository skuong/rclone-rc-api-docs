import { toContainerRequest } from "./container-request";
import type { Env } from "./env";
import { PLAYGROUND_PATH_PREFIX } from "./playground-config";
import { findRateLimitRejection } from "./rate-limit";
import { rcErrorResponse } from "./rc-error";
import type { RcPlayground } from "./rc-playground";
import { findRejection } from "./request-guard";
import { identifyVisitor, visitorCookieHeader } from "./visitor";

/**
 * Checks a /playground/* request, then sends it to the visitor's own
 * container. New visitors get a cookie so later requests reach the same one.
 *
 * `playgrounds` holds one RcPlayground Durable Object, and so one container,
 * per visitor.
 */
export async function handlePlaygroundRequest(
  request: Request,
  env: Env,
  playgrounds: DurableObjectNamespace<RcPlayground>,
): Promise<Response> {
  const rcPath = toRcPath(new URL(request.url).pathname);
  const rejection = findRejection(request, rcPath);
  if (rejection) {
    return rcErrorResponse(rejection.status, rejection.message, rcPath);
  }

  const visitor = identifyVisitor(request);
  const rateLimitMessage = await findRateLimitRejection(request, visitor, env);
  if (rateLimitMessage) {
    return rcErrorResponse(429, rateLimitMessage, rcPath);
  }

  const playground = playgrounds.getByName(visitor.id);
  const response = await playground.fetch(toContainerRequest(request, rcPath));
  if (!visitor.isNew) return response;

  const responseWithCookie = new Response(response.body, response);
  responseWithCookie.headers.append(
    "Set-Cookie",
    visitorCookieHeader(visitor.id),
  );
  return responseWithCookie;
}

/** "/playground/rc/noop" becomes "rc/noop". */
function toRcPath(pathname: string): string {
  return pathname.slice(`${PLAYGROUND_PATH_PREFIX}/`.length);
}
