import { RC_SERVER_ORIGIN } from "./playground-config";

/** Headers that mean something to the Worker but not to the RC server. */
const HEADERS_NOT_FORWARDED = ["Host", "Authorization", "Cookie", "Origin"];

/**
 * Turns a browser request for /playground/<rcPath> into the request the RC
 * server inside the container expects: /<rcPath> with the same method, query,
 * headers and body. The login is dropped because the Worker, not rclone,
 * decides who may use the playground.
 */
export function toContainerRequest(request: Request, rcPath: string): Request {
  const { search } = new URL(request.url);
  const containerUrl = `${RC_SERVER_ORIGIN}/${rcPath}${search}`;
  const containerRequest = new Request(containerUrl, request);
  for (const header of HEADERS_NOT_FORWARDED) {
    containerRequest.headers.delete(header);
  }
  return containerRequest;
}
