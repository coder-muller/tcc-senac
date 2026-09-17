#!/usr/bin/env bash
set -euo pipefail

# Build linux/amd64 on this machine and load it on the VPS over SSH.
# The VPS never builds.

IMAGE="${IMAGE:-moment}"
PLATFORM="${PLATFORM:-linux/amd64}"
DEPLOY_HOST="${DEPLOY_HOST:-user@example.com}"
DEPLOY_DIR="${DEPLOY_DIR:-/home/user/moment}"
KEEP_IMAGES="${KEEP_IMAGES:-3}"
SHA="$(git rev-parse --short HEAD)"
FORCE=0

usage() {
  cat <<'EOF'
Usage: ./scripts/docker-release.sh [--force]

Build linux/amd64, pipe the image to the VPS, git pull, and compose up.

  --force   Deploy even if the working tree is dirty

Environment:
  DEPLOY_HOST   SSH target (default: user@example.com)
  DEPLOY_DIR    Repo path on the VPS (default: /home/user/moment)
  IMAGE         Local image name (default: moment)
  KEEP_IMAGES   SHA tags to keep on the VPS (default: 3)
EOF
}

for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $arg" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ -n "$(git status --porcelain)" ]]; then
  if [[ "$FORCE" -ne 1 ]]; then
    echo "Working tree is dirty. Commit your changes or pass --force." >&2
    exit 1
  fi
  echo "Warning: deploying with a dirty working tree (--force)." >&2
fi

if [[ "$FORCE" -ne 1 ]] && git rev-parse --abbrev-ref '@{u}' >/dev/null 2>&1; then
  if ! git merge-base --is-ancestor HEAD '@{u}'; then
    echo "This commit is not on the remote. Push first (the VPS runs git pull) or pass --force." >&2
    exit 1
  fi
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker daemon is not running." >&2
  exit 1
fi

if ! docker buildx version >/dev/null 2>&1; then
  echo "docker buildx is required to produce linux/amd64 images from macOS." >&2
  exit 1
fi

echo "Checking SSH and Docker on ${DEPLOY_HOST}..."
ssh -o ConnectTimeout=10 "$DEPLOY_HOST" "docker info >/dev/null"

echo "Building ${IMAGE}:${SHA} and ${IMAGE}:latest (${PLATFORM})"

docker buildx build \
  --platform "${PLATFORM}" \
  --load \
  --tag "${IMAGE}:${SHA}" \
  --tag "${IMAGE}:latest" \
  .

echo "Sending ${IMAGE}:${SHA} to ${DEPLOY_HOST} (gzip over SSH)..."
docker save "${IMAGE}:${SHA}" "${IMAGE}:latest" | gzip | ssh "$DEPLOY_HOST" "gunzip | docker load"

echo "Updating compose on the VPS and recreating the container..."
ssh "$DEPLOY_HOST" \
  "$(printf 'IMAGE=%q KEEP_IMAGES=%q DEPLOY_DIR=%q bash -s' "$IMAGE" "$KEEP_IMAGES" "$DEPLOY_DIR")" \
  <<'REMOTE'
set -euo pipefail

cd "$DEPLOY_DIR"

git pull --ff-only

# Blue/green through Traefik, with no request lost:
#
#   1. a second container ("green") starts with the new image, under its own
#      router that carries the same Host rule at a higher priority, so once it
#      is healthy Traefik sends it everything;
#   2. the real container is drained: its healthcheck fails on purpose, Traefik
#      drops it, then compose recreates it while green serves;
#   3. green is drained the same way and removed once the real one is healthy.
#
# Traefik only routes to a healthy container, and stops as soon as one turns
# unhealthy, which is what makes the drain safe.
healthy() {
  [[ "$(docker inspect "$1" --format '{{.State.Health.Status}}' 2>/dev/null)" == "healthy" ]]
}

wait_health() {
  local name="$1" want="$2" i
  for i in $(seq 1 60); do
    [[ "$(docker inspect "$name" --format '{{.State.Health.Status}}' 2>/dev/null)" == "$want" ]] && return 0
    sleep 2
  done
  echo "$name never became $want:" >&2
  docker logs --tail 30 "$name" >&2 || true
  return 1
}

drain() {
  # The healthcheck in docker-compose.yml fails while /tmp/drain exists. A
  # container from before that healthcheck cannot be drained; it just stops.
  if ! docker inspect "$1" --format '{{.Config.Healthcheck.Test}}' | grep -q '/tmp/drain'; then
    echo "$1 has no drain in its healthcheck; skipping the drain." >&2
    return 0
  fi
  docker exec "$1" touch /tmp/drain
  wait_health "$1" unhealthy
  sleep 3 # let Traefik pick up the health event before the container goes
}

green="${IMAGE}-green"

if docker ps --format '{{.Names}}' | grep -qx "$IMAGE"; then
  docker rm -f "$green" >/dev/null 2>&1 || true

  # Labels from the compose file (the new ones), renamed so green never
  # collides with the real container's routers, services and middlewares.
  mapfile -t green_labels < <(docker compose config --format json | python3 scripts/green-labels.py "$IMAGE")
  port="${green_labels[0]}"
  unset 'green_labels[0]'

  label_args=()
  for label in "${green_labels[@]}"; do
    label_args+=(--label "$label")
  done

  health_cmd="test ! -e /tmp/drain && node -e \"fetch('http://127.0.0.1:${port}/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))\""

  # `docker run --env-file` keeps the quotes compose strips, so hand it an
  # unquoted copy that lives only for this call.
  green_env="$(mktemp)"
  chmod 600 "$green_env"
  sed -E "s/^([A-Za-z_][A-Za-z0-9_]*)=\"(.*)\"$/\1=\2/; s/^([A-Za-z_][A-Za-z0-9_]*)='(.*)'$/\1=\2/" .env > "$green_env"

  echo "Starting ${green} beside ${IMAGE}..."
  docker run -d --name "$green" \
    --network traefik-public \
    --env-file "$green_env" \
    --memory 512m \
    --health-cmd "$health_cmd" \
    --health-interval 5s --health-timeout 5s --health-retries 2 --health-start-period 60s \
    "${label_args[@]}" \
    "${IMAGE}:latest" >/dev/null
  rm -f "$green_env"

  if ! wait_health "$green" healthy; then
    docker rm -f "$green" >/dev/null 2>&1 || true
    echo "Aborting: ${IMAGE} was not touched." >&2
    exit 1
  fi

  echo "Draining ${IMAGE}, then recreating it while ${green} serves..."
  drain "$IMAGE" || true
  docker compose up -d
  wait_health "$IMAGE" healthy

  echo "Draining and removing ${green}..."
  drain "$green" || true
  docker stop -t 15 "$green" >/dev/null && docker rm "$green" >/dev/null
else
  docker compose up -d
  wait_health "$IMAGE" healthy || true
fi

# Keep the newest $KEEP_IMAGES unique SHA-tagged images. `latest` points at the
# current SHA, so it is not counted on its own.
keep="$KEEP_IMAGES"
n=0
seen="|"
while read -r id tag; do
  [[ -z "${id:-}" ]] && continue
  [[ "$tag" == "latest" ]] && continue
  [[ "$tag" =~ ^[0-9a-f]{7,12}$ ]] || continue
  [[ "$seen" == *"|$id|"* ]] && continue
  seen="${seen}${id}|"
  n=$((n + 1))
  if (( n > keep )); then
    docker rmi "$id" || true
  fi
done < <(docker images "$IMAGE" --format '{{.ID}} {{.Tag}}')

docker compose ps
REMOTE

echo
echo "Deployed ${IMAGE}:${SHA} to ${DEPLOY_HOST}"
echo "Open https://moment.example.com"
echo
echo "Rollback:"
echo "  ssh ${DEPLOY_HOST} 'docker tag ${IMAGE}:<sha-anterior> ${IMAGE}:latest && cd ${DEPLOY_DIR} && docker compose up -d'"
