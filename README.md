# Enhanced Rclone RC (Remote Control) API docs made with Scalar

Visit live docs here: https://rclone-rc.api.mexhov.com/

<img width="1000" alt="UI for testing API response from rclone rc" src="https://github.com/user-attachments/assets/4b02e089-164b-49b0-ba8f-d4d680db1c67" />

## Motivation
Rclone RC documentation is, with all due respect, not easy to get started with and doesn't have the playground to test.

I made this project so I can test the RC APIs quickly to learn what it's about and if I want to dig deeper, I can use example in the `examples` folder to test syncing between different servers.

This project also serves as a friendly docs when I need to learn and use Rclone again.

## What's documented

Every RC command in **rclone v1.76.1** (97 commands, checked against a running
rclone) plus the plain HTTP endpoints (`/metrics`, `/debug/pprof`, `--rc-serve` file
access). For each one:

- what it does and when to use it, in plain words, with a parameter table and gotchas
- request examples you can send from the page
- every response variant (success, async 202, 400/401/403/404/500) with real example
  bodies and an explanation
- the matching `rclone rc` CLI command

The intro page covers authentication, how to pass remotes, async jobs, `_config` /
`_filter`, error handling and CORS.

## I. Quick Start

### 1. Clone this repo
```bash
git clone https://github.com/skuong/rclone-rc-api-docs.git
cd rclone-rc-api-docs
```

### 2. Install dependencies
```bash
pnpm i
```

### 3. Spin up dev server

```bash
pnpm dev
```

Visit: http://localhost:5173/

### 4. Start an rclone RC server

**Easiest: the Docker playground** (sample files and 5 ready-made remotes):

```bash
cd examples
docker compose -f playground.docker-compose.yaml --env-file .env.example up
```

Log in with `admin` / `rcadminpass` in the docs' **Authentication** box. See
[`examples/README.md`](examples/README.md) for details and `curl` walkthrough scripts.

**Or with rclone installed locally:**

```bash
rclone rcd --rc-allow-origin='http://localhost:5173' --rc-no-auth
```

or with a login:

```bash
rclone rcd --rc-user=rick --rc-pass=astleypass --rc-allow-origin='http://localhost:5173'
```

Now you can play with RC APIs.
<img width="1000" alt="Scalar UI showing sending request to Rclone RC with user and password" src="https://github.com/user-attachments/assets/484bbdde-ab6a-4dd8-9490-16b847b64e4a" />

## II. More Docker examples

```bash
cd examples
docker compose -f local-file.docker-compose.yaml --env-file .env.example up
docker compose -f s3.docker-compose.yaml --env-file .env.example up
docker compose -f webdav.docker-compose.yaml --env-file .env.example up
```

The root [`docker-compose.yaml`](docker-compose.yaml) starts a bare RC server
without a login.

> `--rc-web-gui` was removed in rclone v1.76 and now stops rclone at startup. For a
> web UI, use `rclone gui`.

## III. Live playground on Cloudflare

The hosted docs come with a live playground: pick **Live playground on this site**
as the server and every visitor gets their own rclone RC server, with local, memory,
S3, MinIO, WebDAV and encrypted remotes already filled with sample files. Nothing
to install.

How it works:

- A Cloudflare Worker ([`worker/`](worker)) serves the docs and sends requests for
  `/playground/*` to the visitor's own container. A cookie ties each browser to its
  container.
- Each container ([`container/`](container)) runs `rclone rcd`, `rclone serve s3`,
  `rclone serve webdav` and MinIO, seeded from
  [`examples/playground/sample-data`](examples/playground/sample-data). It has no
  internet access and sleeps after 10 idle minutes; the next visit starts fresh.
- The Worker turns off commands that would stop the server or that it can't run
  (`core/command`, `core/quit`, `rc/fatal`, `rc/panic`, `operations/copyurl`,
  `mount/mount`, `debug/*`) and limits uploads to 10 MiB. Per IP address it allows
  120 requests and 5 new playgrounds a minute (`[[ratelimits]]` in
  [`wrangler.toml`](wrangler.toml)).

### Run and deploy it

You need Docker running, because wrangler builds the container image. The first
build compiles MinIO from source (MinIO stopped publishing images in 2025), which
takes a few minutes; later builds reuse it.

```bash
pnpm dev:worker   # docs + playground on http://localhost:8787
pnpm deploy       # build the docs and deploy the Worker and container
```

Containers need the Workers Paid plan. See
[Cloudflare's pricing](https://developers.cloudflare.com/workers/platform/pricing/).

## IV. Checking the docs

```bash
pnpm validate        # OpenAPI validity + doc-quality rules for every endpoint
pnpm validate --rc-url=http://localhost:5572 --rc-auth=admin:rcadminpass
                     # ...and compare with the commands a running rclone reports
pnpm try-examples    # send every request example to the playground
pnpm test            # unit tests for the playground Worker
```

The spec lives in [`public/openapi.yaml`](public/openapi.yaml).
