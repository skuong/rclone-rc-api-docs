import type { Env } from "./env";
import { handlePlaygroundRequest } from "./playground-request";
import { PLAYGROUND_PATH_PREFIX } from "./playground-config";

export { RcPlayground } from "./rc-playground";

/**
 * Serves the docs site and sends /playground/* requests to the visitor's own
 * rclone RC server. wrangler.toml only routes /playground/* to this Worker
 * first; every other path is served straight from the static assets.
 */
export default {
  fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith(`${PLAYGROUND_PATH_PREFIX}/`)) {
      return handlePlaygroundRequest(request, env, ctx.exports.RcPlayground);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
