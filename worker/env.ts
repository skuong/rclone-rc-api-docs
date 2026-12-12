/** Bindings declared in wrangler.toml. */
export interface Env {
  /** The built docs site (the Vite output in ./dist). */
  ASSETS: Fetcher;
  /** Caps playground requests per IP address per minute. */
  REQUEST_RATE_LIMITER: RateLimit;
  /** Caps new playgrounds (containers) per IP address per minute. */
  NEW_PLAYGROUND_RATE_LIMITER: RateLimit;
}
