# Examples

Docker setups for trying the rclone RC API, plus small `curl` scripts that walk
through common tasks. You only need Docker. All commands below are run from this
`examples/` folder.

| Setup | What you get | Login |
|---|---|---|
| [`playground.docker-compose.yaml`](playground.docker-compose.yaml) (**start here**) | RC server + S3 server + WebDAV server, sample files, 5 remotes ready to use | `admin` / `rcadminpass` |
| [`local-file.docker-compose.yaml`](local-file.docker-compose.yaml) | RC server with your `./data` folder as `local:` | none (`--rc-no-auth`) |
| [`s3.docker-compose.yaml`](s3.docker-compose.yaml) | RC server + an S3-compatible server, remote `s3:` | `admin` / `rcadminpass` |
| [`webdav.docker-compose.yaml`](webdav.docker-compose.yaml) | RC server + a WebDAV server, remote `webdav:` | none (`--rc-no-auth`) |

Logins and keys come from [`.env.example`](.env.example). Copy it to `.env` and
change it if you like.

## The playground

```bash
docker compose -f playground.docker-compose.yaml --env-file .env.example up
```

Then open the docs (`pnpm dev` → http://localhost:5173, or the live site), enter
`admin` / `rcadminpass` in the **Authentication** box and send any example.

| Remote | What it is |
|---|---|
| `data:` | Local folder `/data` with sample files (`hello.txt`, `notes/todo.md`, `photos/*.jpg`) |
| `mem:` | In-memory storage: empty, lost on restart. Good as a scratch destination |
| `s3:` | S3-compatible storage (`rclone serve s3`). Bucket `s3:playground` holds a copy of the sample files |
| `webdav:` | A WebDAV server (`rclone serve webdav`) with a copy of the sample files |
| `secret:` | Encrypted ([crypt](https://rclone.org/crypt/)) remote stored in `data:encrypted` |

| Port | Use |
|---|---|
| `5572` | RC API. Also `GET /metrics` and `GET /[remote:]/path` for browsing files |
| `9000` | S3 API (keys `playground` / `playgroundsecret`) |
| `8081-8085` | For servers you start with `serve/start` (e.g. `"addr": ":8081"`) |

Start over with fresh sample data:

```bash
docker compose -f playground.docker-compose.yaml down -v
```

## Walkthrough scripts

With the playground running:

```bash
./curl/01-basics.sh                # noop, version, list remotes and files, copy and read a file
./curl/02-async-job.sh             # background copy with _async, poll job/status, check the result
./curl/03-batch.sh                 # several commands in one job/batch request
./curl/04-filters-and-options.sh   # _config / _filter, dry runs, options/local
./curl/05-serve-and-http.sh        # serve/start WebDAV, GET files with Range, Prometheus metrics
```

Each script prints every request before its response. To use another server, set
`RC_URL`, `RC_USER` and `RC_PASS`.

## The other setups

```bash
docker compose -f local-file.docker-compose.yaml --env-file .env.example up
docker compose -f s3.docker-compose.yaml --env-file .env.example up
docker compose -f webdav.docker-compose.yaml --env-file .env.example up
```

Their rclone configs are in [`rclone-config/`](rclone-config). To point the S3
example at a real MinIO, AWS or Ceph server, edit `rclone-config/s3/rclone.conf`.

## Notes

- `--rc-web-gui` was removed in rclone v1.76 and now stops rclone at startup. For a
  web UI, run `rclone gui`.
- Mounting (`mount/mount`) needs FUSE inside the container (`--device /dev/fuse
  --cap-add SYS_ADMIN`), so these setups don't include it.
- Don't publish a server started with `--rc-no-auth` beyond your own machine.
