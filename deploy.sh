#!/bin/bash
set -e
DEPLOY_ENV="${DEPLOY_ENV:-test}"
DEPLOY_SHA="${DEPLOY_SHA:-unknown}"
echo "Deploying BrainBytes to $DEPLOY_ENV - commit $DEPLOY_SHA"
if [ -z "$MONGODB_URI" ]; then
  echo "ERROR: MONGODB_URI is required."
  exit 1
fi
docker-compose build --no-cache
docker-compose up -d --remove-orphans
echo "Deployment complete."