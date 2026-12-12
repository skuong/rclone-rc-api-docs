import { describe, expect, it } from "vitest";
import { VISITOR_COOKIE_NAME } from "./playground-config";
import { identifyVisitor, visitorCookieHeader } from "./visitor";

const SAVED_ID = "0b5c4b1e-8f2a-4c51-9d6e-3a7f2b8c9d10";

function requestWithCookie(cookie?: string): Request {
  const headers: Record<string, string> = cookie ? { Cookie: cookie } : {};
  return new Request("https://docs.example/playground/rc/noop", { headers });
}

describe("identifyVisitor", () => {
  it("reuses the id saved in the cookie", () => {
    const cookie = `theme=dark; ${VISITOR_COOKIE_NAME}=${SAVED_ID}`;
    expect(identifyVisitor(requestWithCookie(cookie))).toEqual({
      id: SAVED_ID,
      isNew: false,
    });
  });

  it("makes a new id when there is no cookie", () => {
    const visitor = identifyVisitor(requestWithCookie());
    expect(visitor.isNew).toBe(true);
    expect(visitor.id).not.toBe(SAVED_ID);
  });

  it("ignores a cookie that isn't a UUID", () => {
    const cookie = `${VISITOR_COOKIE_NAME}=../../other`;
    expect(identifyVisitor(requestWithCookie(cookie)).isNew).toBe(true);
  });
});

describe("visitorCookieHeader", () => {
  it("keeps the cookie to the playground path and away from scripts", () => {
    const header = visitorCookieHeader(SAVED_ID);
    expect(header).toContain(`${VISITOR_COOKIE_NAME}=${SAVED_ID}`);
    expect(header).toContain("Path=/playground");
    expect(header).toContain("HttpOnly");
  });
});
