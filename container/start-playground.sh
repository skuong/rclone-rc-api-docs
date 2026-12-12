#!/bin/sh
# Starts the storage servers, fills them with the sample files, then runs the
# RC server in the foreground. The RC server only opens its port once every
# remote is ready, so the Worker's readiness check also waits for the seeding.
set -eu

export RCLONE_CONFIG=/config/rclone.conf
SAMPLE_DATA=/seed/sample-data

mkdir -p /config /data/encrypted /srv/s3 /srv/webdav /srv/minio
cp /seed/rclone.conf "$RCLONE_CONFIG"
cp -r "$SAMPLE_DATA/." /data/

rclone serve s3 /srv/s3 --addr 127.0.0.1:9000 \
  --auth-key playground,playgroundsecret &
rclone serve webdav /srv/webdav --addr 127.0.0.1:8080 &
MINIO_ROOT_USER=minioadmin MINIO_ROOT_PASSWORD=minioadminpass \
  minio server /srv/minio --address 127.0.0.1:9100 \
  --console-address 127.0.0.1:9101 --quiet &

# Waits until the remote answers, giving up after about 30 seconds.
wait_for_remote() {
  attempt=0
  until rclone lsd "$1" >/dev/null 2>&1; do
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 60 ]; then
      echo "remote $1 did not start" >&2
      exit 1
    fi
    sleep 0.5
  done
}

for remote in s3: webdav: minio:; do
  wait_for_remote "$remote"
done

rclone mkdir s3:playground
rclone mkdir minio:playground
rclone copy "$SAMPLE_DATA" s3:playground
rclone copy "$SAMPLE_DATA" minio:playground
rclone copy "$SAMPLE_DATA" webdav:
echo "playground seeded"

# Only the Worker can reach this port, and it decides which requests get
# through, so the RC server itself needs no login.
exec rclone rcd \
  --rc-addr=:5572 \
  --rc-no-auth \
  --rc-enable-metrics \
  --rc-serve \
  --log-level=INFO
