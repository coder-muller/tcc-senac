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

docker compose up -d

# Drop leftover registry images from the previous publish flow, if any.
registry_ids="$(docker images 'registry.example.com/moment' -q | sort -u || true)"
if [[ -n "$registry_ids" ]]; then
  echo "$registry_ids" | xargs docker rmi || true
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
