import { MAX_REQUEST_BODY_BYTES } from "./playground-config";

export interface RejectedRequest {
  status: number;
  message: string;
}

/** Commands the shared playground refuses, with the reason shown to users. */
const BLOCKED_COMMANDS: ReadonlyMap<string, string> = new Map([
  ["core/command", "it runs rclone command-line commands"],
  ["core/quit", "it would stop your playground server"],
  ["rc/fatal", "it would crash your playground server"],
  ["rc/panic", "it would crash your playground server"],
  ["operations/copyurl", "the playground has no internet access"],
  ["mount/mount", "mounting needs FUSE, which the playground doesn't have"],
]);

/** Groups of commands the playground refuses, by path prefix. */
const BLOCKED_PREFIXES: ReadonlyMap<string, string> = new Map([
  ["debug/", "it changes or profiles the Go runtime of the server"],
]);

/**
 * Decides whether a playground request may reach the RC server.
 * Returns why it's refused, or undefined when it may go through.
 * `rcPath` is the RC path without the leading slash, like "rc/noop".
 */
export function findRejection(
  request: Request,
  rcPath: string,
): RejectedRequest | undefined {
  const blockedReason = findBlockedReason(rcPath);
  if (blockedReason) {
    return {
      status: 403,
      message: `${rcPath} is turned off in the live playground: ${blockedReason}. Run rclone yourself to try it.`,
    };
  }
  if (bodyLength(request) > MAX_REQUEST_BODY_BYTES) {
    const limitInMiB = MAX_REQUEST_BODY_BYTES / (1024 * 1024);
    return {
      status: 413,
      message: `The live playground accepts requests up to ${limitInMiB} MiB.`,
    };
  }
  return undefined;
}

function findBlockedReason(rcPath: string): string | undefined {
  const commandReason = BLOCKED_COMMANDS.get(rcPath);
  if (commandReason) return commandReason;
  for (const [prefix, reason] of BLOCKED_PREFIXES) {
    if (rcPath.startsWith(prefix)) return reason;
  }
  return undefined;
}

function bodyLength(request: Request): number {
  return Number(request.headers.get("Content-Length") ?? 0);
}
