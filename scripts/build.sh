#!/bin/bash
# 构建所有服务的 Docker 镜像（本地构建，不推送）
# Build all service Docker images (local build, no push)
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "=== Building backend images ==="

cd "$PROJECT_ROOT/project/36flow-backend"

DATE_TAG="$(node -e "console.log(new Date().toISOString().slice(0, 10).replace(/-/g, ''))")"
GIT_HASH="$(git rev-parse --short HEAD)"
IMAGE_TAG="${DATE_TAG}-${GIT_HASH}"

# 构建 36flow-server（不带 -p，不推送到远端）
echo "--- Building 36flow-server ---"
node scripts/build-docker.mjs 36flow-server

# 构建 36flow-ai
echo "--- Building 36flow-ai ---"
node scripts/build-docker.mjs 36flow-ai

# 重新 tag 为 docker-compose 期望的名称
echo "--- Tagging images for docker-compose ---"
docker tag "36flow-server:${IMAGE_TAG}" 36flow/36flow-server:latest
docker tag "36flow-ai:${IMAGE_TAG}" 36flow/36flow-ai:latest

echo "=== Building frontend image ==="

cd "$PROJECT_ROOT/project/36flow-web"
docker build \
  -t 36flow/36flow-web:latest .

echo "=== All images built successfully ==="
echo ""
echo "Images:"
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" | grep -E "36flow|REPOSITORY"
echo ""
echo "Run 'docker compose up -d --pull never' to start all services with local images."
