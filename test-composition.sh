#!/bin/sh

set -eu

echo "Starting BrainBytes containers..."
docker-compose up -d --build --remove-orphans

echo "Waiting for services to become healthy..."
sleep 15

echo "Checking Docker Compose service status..."
docker-compose ps

if docker-compose ps | grep -i "unhealthy"; then
  echo "Service check failed: at least one container is unhealthy."
  exit 1
fi

echo "Checking backend health from inside backend container..."
docker-compose exec -T backend wget -qO- http://127.0.0.1:3000/api/health

echo "Checking frontend-to-backend communication through Docker network..."
docker-compose exec -T frontend wget -qO- http://backend:3000/api/health

echo "Checking frontend service from inside frontend container..."
docker-compose exec -T frontend wget -q --spider http://127.0.0.1:3000/

echo "Running backend API and persistence tests..."
docker-compose exec -T backend node tests/chat.test.js

echo "All composition checks passed."
