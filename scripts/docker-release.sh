#!/usr/bin/env bash
set -euo pipefail

# Build the linux/amd64 image on this machine and publish SHA + latest to the registry.
# The VPS never builds — it only pulls. See scripts/docker-release.sh.

IMAGE="${IMAGE:-registry.example.com/moment}"
PLATFORM="${PLATFORM:-linux/amd64}"
SHA="$(git rev-parse --short HEAD)"

if ! docker info >/dev/null 2>&1; then
  echo "Docker daemon is not running." >&2
  exit 1
fi

if ! docker buildx version >/dev/null 2>&1; then
  echo "docker buildx is required to produce linux/amd64 images from macOS." >&2
  exit 1
fi

echo "Building ${IMAGE}:${SHA} and ${IMAGE}:latest (${PLATFORM})"

docker buildx build \
  --platform "${PLATFORM}" \
  --load \
  --tag "${IMAGE}:${SHA}" \
  --tag "${IMAGE}:latest" \
  .

echo "Pushing ${IMAGE}:${SHA} and ${IMAGE}:latest"
docker push "${IMAGE}:${SHA}"
docker push "${IMAGE}:latest"

echo
echo "Published:"
echo "  ${IMAGE}:${SHA}"
echo "  ${IMAGE}:latest"
echo
echo "On the VPS:"
echo "  cd ~/moment && git pull && docker compose pull && docker compose up -d"
