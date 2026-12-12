import {
  VISITOR_COOKIE_MAX_AGE_SECONDS,
  VISITOR_COOKIE_NAME,
  PLAYGROUND_PATH_PREFIX,
} from "./playground-config";

export interface Visitor {
  /** Names the visitor's own playground container. */
  id: string;
  /** True when the browser sent no valid cookie, so one must be set. */
  isNew: boolean;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Reads the visitor id from the cookie, or makes a new one. */
export function identifyVisitor(request: Request): Visitor {
  const savedId = readCookie(request, VISITOR_COOKIE_NAME);
  if (savedId && UUID_PATTERN.test(savedId)) {
    return { id: savedId, isNew: false };
  }
  return { id: crypto.randomUUID(), isNew: true };
}

/** The Set-Cookie header value that saves the visitor id. */
export function visitorCookieHeader(visitorId: string): string {
  return [
    `${VISITOR_COOKIE_NAME}=${visitorId}`,
    `Path=${PLAYGROUND_PATH_PREFIX}`,
    `Max-Age=${VISITOR_COOKIE_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
  ].join("; ");
}

function readCookie(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.get("Cookie") ?? "";
  for (const cookie of cookieHeader.split(";")) {
    const [cookieName, ...valueParts] = cookie.trim().split("=");
    if (cookieName === name) return valueParts.join("=");
  }
  return undefined;
}
