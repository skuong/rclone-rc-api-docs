/** URL prefix of the live playground: /playground/rc/noop runs rc/noop. */
export const PLAYGROUND_PATH_PREFIX = "/playground";

/** Port the rclone RC server listens on inside the container. */
export const RC_SERVER_PORT = 5572;

/** Base URL for requests to the RC server. rclone refuses other host names
 *  on its loopback port (DNS rebinding protection), so use localhost. */
export const RC_SERVER_ORIGIN = `http://localhost:${RC_SERVER_PORT}`;

/** Name of the image in wrangler.toml ([containers.images.base]). */
export const CONTAINER_IMAGE_NAME = "base";

/** 1/4 vCPU and 1 GiB of memory: enough for rclone plus MinIO. */
export const CONTAINER_INSTANCE_TYPE = "basic";

/** A container sleeps after this long without requests. Its disk is not
 *  kept, so the next request starts again from fresh sample files. */
export const IDLE_TIMEOUT_MS = 10 * 60 * 1000;

/** How long a cold start (servers plus sample files) may take. */
export const STARTUP_TIMEOUT_MS = 45 * 1000;

/** Largest request body the playground accepts, such as an uploaded file. */
export const MAX_REQUEST_BODY_BYTES = 10 * 1024 * 1024;

/** Cookie that ties a browser to its own playground container. */
export const VISITOR_COOKIE_NAME = "rc_playground_visitor";

/** How long the browser keeps the visitor cookie. */
export const VISITOR_COOKIE_MAX_AGE_SECONDS = 24 * 60 * 60;
