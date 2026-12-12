/**
 * Tells the Workers types what this Worker exports, so that
 * `ctx.exports.RcPlayground` is typed as a Durable Object namespace.
 * Keep `durableNamespaces` in step with the `[exports]` table in wrangler.toml.
 */
declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import("./index");
    durableNamespaces: "RcPlayground";
  }
}
