# Image for the live playground: one rclone RC server per visitor, with local,
# S3, WebDAV, MinIO, memory and encrypted remotes already set up.
# Built by wrangler with the repository root as build context (see wrangler.toml).

# MinIO stopped publishing images and binaries in 2025, so build its last
# community release from source. The Debian-based Go image already has git.
FROM golang:1.24 AS minio-build
ARG MINIO_RELEASE=RELEASE.2025-09-07T16-13-09Z
RUN git clone --depth 1 --branch "$MINIO_RELEASE" https://github.com/minio/minio /src
WORKDIR /src
RUN CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o /out/minio .

FROM rclone/rclone:1.76.1
COPY --from=minio-build /out/minio /usr/local/bin/minio
COPY container/rclone.conf /seed/rclone.conf
COPY examples/playground/sample-data /seed/sample-data
COPY --chmod=755 container/start-playground.sh /usr/local/bin/start-playground
EXPOSE 5572
ENTRYPOINT ["/usr/local/bin/start-playground"]
