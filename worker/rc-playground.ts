import { DurableObject } from "cloudflare:workers";
import type { Env } from "./env";
import {
  CONTAINER_IMAGE_NAME,
  CONTAINER_INSTANCE_TYPE,
  IDLE_TIMEOUT_MS,
  RC_SERVER_PORT,
} from "./playground-config";
import { rcErrorResponse } from "./rc-error";
import { waitForRcServer } from "./wait-for-rc-server";

/**
 * One visitor's playground: a Durable Object that owns one container running
 * the rclone RC server, and forwards the visitor's requests to it.
 */
export class RcPlayground extends DurableObject<Env> {
  /** Settles once the RC server in the running container answers. */
  private rcServerReady: Promise<void> | undefined;

  async fetch(request: Request): Promise<Response> {
    try {
      await this.ensureRcServerReady();
    } catch (error) {
      console.error("Playground container did not start", error);
      const message =
        "Your playground server could not start. Try again in a minute.";
      const rcPath = new URL(request.url).pathname.slice(1);
      return rcErrorResponse(503, message, rcPath);
    }
    return this.container.getTcpPort(RC_SERVER_PORT).fetch(request);
  }

  private ensureRcServerReady(): Promise<void> {
    if (!this.container.running) this.rcServerReady = undefined;
    this.rcServerReady ??= this.startRcServer().catch((error: unknown) => {
      this.rcServerReady = undefined;
      throw error;
    });
    return this.rcServerReady;
  }

  private async startRcServer(): Promise<void> {
    const container = this.container;
    if (!container.running) {
      container.start({
        image: this.imageReference(),
        instance: CONTAINER_INSTANCE_TYPE,
        enableInternet: false,
      });
    }
    await container.setInactivityTimeout(IDLE_TIMEOUT_MS);
    await waitForRcServer(container.getTcpPort(RC_SERVER_PORT));
  }

  private imageReference(): string {
    const image = this.container.images[CONTAINER_IMAGE_NAME];
    if (!image) {
      throw new Error(`No "${CONTAINER_IMAGE_NAME}" image in wrangler.toml`);
    }
    return image;
  }

  private get container(): Container {
    const container = this.ctx.container;
    if (!container) {
      throw new Error("RcPlayground has no container in wrangler.toml");
    }
    return container;
  }
}
