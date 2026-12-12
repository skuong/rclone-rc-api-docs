/**
 * Builds an error response in the same JSON shape rclone uses, so the docs
 * page shows playground errors like any other RC error.
 */
export function rcErrorResponse(
  status: number,
  message: string,
  rcPath: string,
): Response {
  const body = { error: message, input: null, path: rcPath, status };
  return Response.json(body, { status });
}
