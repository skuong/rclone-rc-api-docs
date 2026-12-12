import { describe, expect, it } from "vitest";
import { MAX_REQUEST_BODY_BYTES } from "./playground-config";
import { findRejection } from "./request-guard";

function postRequest(headers: Record<string, string> = {}): Request {
  return new Request("https://docs.example/playground/x", {
    method: "POST",
    headers,
  });
}

describe("findRejection", () => {
  it("lets ordinary commands through", () => {
    expect(findRejection(postRequest(), "operations/list")).toBeUndefined();
    expect(findRejection(postRequest(), "rc/noop")).toBeUndefined();
  });

  it("refuses a blocked command with 403 and the reason", () => {
    const rejection = findRejection(postRequest(), "core/command");
    expect(rejection?.status).toBe(403);
    expect(rejection?.message).toContain("core/command is turned off");
  });

  it("refuses every command under a blocked prefix", () => {
    expect(findRejection(postRequest(), "debug/set-gc-percent")?.status).toBe(
      403,
    );
    expect(findRejection(postRequest(), "debug/pprof/heap")?.status).toBe(403);
  });

  it("refuses bodies over the size limit with 413", () => {
    const tooBig = String(MAX_REQUEST_BODY_BYTES + 1);
    const rejection = findRejection(
      postRequest({ "Content-Length": tooBig }),
      "operations/uploadfile",
    );
    expect(rejection?.status).toBe(413);
  });
});
