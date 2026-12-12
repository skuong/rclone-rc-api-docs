#!/usr/bin/env node
// Validates public/openapi.yaml:
//  1. It is a valid OpenAPI 3.1 document and every $ref resolves.
//  2. Every RC command is documented to the same standard (summary, description,
//     request example(s), an example for every JSON response, an explained 200).
//  3. Optionally (--rc-url=http://localhost:5572) every command the running
//     rclone reports in rc/list is documented, and nothing documented is missing.
//
// Usage:
//   node scripts/validate-openapi.mjs [path/to/openapi.yaml] [--rc-url=URL] [--rc-auth=user:pass]

import { readFile } from "node:fs/promises";
import { validate, dereference } from "@scalar/openapi-parser";
import { parse } from "yaml";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--")) ?? "public/openapi.yaml";
const rcUrl = args.find((a) => a.startsWith("--rc-url="))?.split("=")[1];
const rcAuth = args.find((a) => a.startsWith("--rc-auth="))?.split("=")[1];

const text = await readFile(file, "utf8");
const errors = [];
const warn = (msg) => errors.push(msg);

// 1. Structural validation
const result = await validate(text);
if (!result.valid) {
  for (const e of result.errors ?? []) warn(`schema: ${e.message} ${e.path ?? ""}`);
}
const { schema } = await dereference(text);
const raw = parse(text);

// 2. Documentation quality rules
const PUBLIC = new Set([
  "rc/noop", "rc/error", "rc/list", "core/version", "core/stats",
  "core/transferred", "core/group-list", "core/du", "vfs/list", "vfs/stats",
  "vfs/queue", "cache/stats",
]);
const opIds = new Set();
let commands = 0;

for (const [path, item] of Object.entries(schema.paths ?? {})) {
  for (const [method, op] of Object.entries(item)) {
    if (!["get", "post", "put", "delete", "patch", "head", "options"].includes(method)) continue;
    const where = `${method.toUpperCase()} ${path}`;
    if (!op.summary) warn(`${where}: missing summary`);
    if (!op.description || op.description.length < 80) warn(`${where}: description missing or too short`);
    if (!op.operationId) warn(`${where}: missing operationId`);
    else if (opIds.has(op.operationId)) warn(`${where}: duplicate operationId ${op.operationId}`);
    opIds.add(op.operationId);
    if (!op.tags?.length) warn(`${where}: missing tags`);

    for (const [code, resp] of Object.entries(op.responses ?? {})) {
      if (!resp.description || resp.description.length < 10) warn(`${where} ${code}: response needs an explanation`);
      for (const [ct, media] of Object.entries(resp.content ?? {})) {
        const has = media.example !== undefined || Object.keys(media.examples ?? {}).length > 0;
        if (!has && !op.deprecated) warn(`${where} ${code} ${ct}: no response example`);
      }
    }
    if (method !== "post") continue;
    commands++;
    const cmd = path.slice(1);
    const errorOnly = ["rc/error", "rc/fatal", "rc/panic"].includes(cmd);
    if (!op.responses?.["200"] && !op.deprecated && !errorOnly) warn(`${where}: no 200 response`);

    // Request examples
    const body = op.requestBody?.content ?? {};
    const json = body["application/json"];
    if (!op.deprecated) {
      if (json) {
        if (!json.examples || Object.keys(json.examples).length === 0) warn(`${where}: no named request examples`);
        for (const [name, ex] of Object.entries(json.examples ?? {})) {
          if (!ex.summary) warn(`${where}: request example "${name}" has no summary`);
        }
      } else if (!body["multipart/form-data"]) {
        warn(`${where}: no request body documented`);
      }
    }

    // Security must match rclone's NoAuth flag
    const rawOp = raw.paths[path][method];
    const isPublic = Array.isArray(rawOp.security) && rawOp.security.length === 0;
    if (PUBLIC.has(cmd) !== isPublic && !op.deprecated) {
      warn(`${where}: security should be ${PUBLIC.has(cmd) ? "[] (public)" : "basicAuth"}`);
    }
    if (!isPublic && !op.deprecated) {
      if (!op.responses?.["401"]) warn(`${where}: protected endpoint should document 401`);
      if (!op.responses?.["403"]) warn(`${where}: protected endpoint should document 403`);
    }
  }
}

// 3. Coverage against a live rclone
if (rcUrl) {
  const headers = { "Content-Type": "application/json" };
  if (rcAuth) headers.Authorization = "Basic " + Buffer.from(rcAuth).toString("base64");
  const res = await fetch(`${rcUrl.replace(/\/$/, "")}/rc/list`, { method: "POST", headers, body: "{}" });
  const { commands: live } = await res.json();
  const documented = new Set(
    Object.entries(schema.paths).filter(([, i]) => i.post && !i.post.deprecated).map(([p]) => p.slice(1)),
  );
  const liveSet = new Set(live.map((c) => c.Path));
  for (const c of liveSet) if (!documented.has(c) && !c.startsWith("cache/")) warn(`coverage: ${c} is in rc/list but not documented`);
  for (const c of documented) if (!liveSet.has(c) && !c.startsWith("cache/")) warn(`coverage: ${c} is documented but not in rc/list`);
  for (const c of live) {
    if (c.NoAuth !== PUBLIC.has(c.Path) && !c.Path.startsWith("cache/")) warn(`coverage: auth flag for ${c.Path} differs from rclone (NoAuth=${c.NoAuth})`);
  }
  console.log(`rclone at ${rcUrl} reports ${live.length} commands`);
}

console.log(`${file}: ${commands} POST commands, ${Object.keys(schema.paths).length} paths checked`);
if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log("OK");
