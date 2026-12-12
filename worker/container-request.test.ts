import { describe, expect, it } from "vitest";
import { toContainerRequest } from "./container-request";

describe("toContainerRequest", () => {
  const browserRequest = new Request(
    "https://docs.example/playground/operations/list?verbose=1",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Basic YWRtaW46cmNhZG1pbnBhc3M=",
        Cookie: "rc_playground_visitor=abc",
        Origin: "https://docs.example",
      },
      body: JSON.stringify({ fs: "data:", remote: "" }),
    },
  );
  const containerRequest = toContainerRequest(
    browserRequest,
    "operations/list",
  );

  it("keeps the RC path, query, method and body", async () => {
    expect(containerRequest.url).toBe(
      "http://localhost:5572/operations/list?verbose=1",
    );
    expect(containerRequest.method).toBe("POST");
    expect(await containerRequest.json()).toEqual({ fs: "data:", remote: "" });
  });

  it("drops the login, cookie and origin", () => {
    expect(containerRequest.headers.get("Authorization")).toBeNull();
    expect(containerRequest.headers.get("Cookie")).toBeNull();
    expect(containerRequest.headers.get("Origin")).toBeNull();
    expect(containerRequest.headers.get("Content-Type")).toBe(
      "application/json",
    );
  });
});
