#!/usr/bin/env node
// Sends every request example in public/openapi.yaml to a running rclone RC
// server (the Docker playground) and reports which status code came back, so
// broken or outdated examples are easy to spot.
//
// Usage:
//   node scripts/try-examples.mjs [--rc-url=http://localhost:5572] [--rc-auth=admin:rcadminpass]
//                                 [--only=operations/] [--verbose]
//
// Examples that would stop the server, change global state for a long time or
// need things the playground doesn't have (FUSE, OAuth, Google Drive…) are
// skipped. They are listed in SKIP below with the reason.

import { readFile } from "node:fs/promises";
import { parse } from "yaml";

const args = process.argv.slice(2);
const opt = (name, def) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? def;
const rcUrl = opt("rc-url", "http://localhost:5572");
const rcAuth = opt("rc-auth", "admin:rcadminpass");
const only = opt("only", "");
const verbose = args.includes("--verbose");

const SKIP = {
  "core/quit": "stops the server",
  "core/obscure": "",
  "core/command": "runs arbitrary rclone commands",
  "core/stats-reset": "",
  "config/setpath": "changes the config file in use",
  "config/unlock": "would encrypt the config file",
  "config/delete": "deletes playground remotes",
  "config/create": "may create remotes (run by hand)",
  "config/oauthstatus": "needs an OAuth flow",
  "config/oauthstop": "needs an OAuth flow",
  "config/password": "changes passwords",
  "config/update": "changes playground remotes",
  "config/unset": "changes playground remotes",
  "mount/mount": "needs FUSE",
  "mount/unmount": "needs FUSE",
  "mount/unmountall": "needs FUSE",
  "operations/purge": "deletes files",
  "operations/delete": "deletes files",
  "operations/deletefile": "deletes files",
  "operations/rmdirs": "deletes folders",
  "operations/movefile": "moves sample files",
  "operations/settier": "needs a tiered backend",
  "operations/index": "writes index.html files into the sample data",
  "operations/copyurl": "downloads from the internet",
  "operations/uploadfile": "needs multipart/form-data",
  "sync/move": "moves sample files",
  "sync/sync": "deletes files in the destination",
  "sync/bisync": "changes both sides",
  "options/set": "changes global options",
  "debug/set-soft-memory-limit": "",
  "debug/set-gc-percent": "",
  "backend/command": "some examples need other backends",
  "job/stop": "needs a running job",
  "job/stopgroup": "needs a running job",
  "core/kill": "",
};
// Commands and example names that are meant to fail (they show an error response).
const ERROR_COMMANDS = new Set(["rc/error", "rc/fatal", "rc/panic"]);
const EXPECT_ERROR = /^(bad|missing|wrong|error|notFound|invalid|unknown|fail)/i;
// Errors that mean "this example needs something the playground doesn't have"
// (another remote, a running job/server, a cache remote...). Reported, not failed.
const NEEDS_SETUP =
  /didn't find section in config file|no VFS found with name \\"gdrive|job not found|server with id=.* not found|couldn't find method \\"cache\/|does not support|doesn't support|ListMultipartUploads|not found in queue|no such file or directory/;

const spec = parse(await readFile("public/openapi.yaml", "utf8"));
const headers = { "Content-Type": "application/json" };
if (rcAuth) headers.Authorization = "Basic " + Buffer.from(rcAuth).toString("base64");

const post = async (cmd, body) => {
  const res = await fetch(`${rcUrl}/${cmd}`, { method: "POST", headers, body: JSON.stringify(body) });
  return { status: res.status, text: await res.text() };
};

// Start a server on data: so the vfs/* examples have a VFS to talk to.
const served = await post("serve/start", { type: "http", fs: "data:", addr: "127.0.0.1:0", vfs_cache_mode: "writes" });
const serveId = served.status === 200 ? JSON.parse(served.text).id : undefined;

let ok = 0;
let failed = 0;
let skipped = 0;
let needsSetup = 0;
for (const [path, item] of Object.entries(spec.paths)) {
  const op = item.post;
  const cmd = path.slice(1);
  if (!op || op.deprecated || !cmd.startsWith(only)) continue;
  if (cmd in SKIP) {
    skipped++;
    if (verbose) console.log(`skip  ${cmd}  ${SKIP[cmd]}`);
    continue;
  }
  const examples = op.requestBody?.content?.["application/json"]?.examples ?? { empty: { value: {} } };
  for (const [name, ex] of Object.entries(examples)) {
    const res = await post(cmd, ex.value ?? {});
    const text = res.text.replace(/\s+/g, " ");
    const documented = Object.keys(op.responses ?? {}).includes(String(res.status));
    const expectedError = ERROR_COMMANDS.has(cmd) || EXPECT_ERROR.test(name);
    let verdict = "ok  ";
    if (!documented) verdict = "FAIL";
    else if (res.status >= 300 && !expectedError) verdict = NEEDS_SETUP.test(text) ? "need" : "FAIL";
    if (verdict === "ok  ") ok++;
    else if (verdict === "need") needsSetup++;
    else failed++;
    if (verdict === "FAIL" || verbose) {
      console.log(`${verdict}  ${res.status}  ${cmd}  [${name}]${documented ? "" : "  (status not documented)"}`);
      if (verdict !== "ok  ") console.log("      " + text.slice(0, 300));
    }
  }
}
if (serveId) await post("serve/stop", { id: serveId });
console.log(
  `\n${ok} ok, ${failed} failed, ${needsSetup} need extra setup (other remotes, running jobs…), ${skipped} commands skipped`,
);
process.exit(failed ? 1 : 0);
