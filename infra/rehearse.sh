#!/bin/sh
# Exercise two local builds and restore the original in an isolated Compose project.
set -eu
original=${1:?Original local image}
candidate=${2:?Candidate local image}
export COMPOSE_PROJECT_NAME=elfudo-rehearsal-$$
export SITE_IMAGE=$original
trap 'docker compose down' EXIT
for SITE_IMAGE in "$original" "$candidate" "$original"; do
  docker compose up --pull never --wait --wait-timeout 60 site
  container=$(docker compose ps -q site)
  test "$(docker inspect -f '{{.Image}}' "$container")" = "$(docker image inspect -f '{{.Id}}' "$SITE_IMAGE")"
  test -z "$(docker port "$container")"
  echo "Healthy, no published ports: $SITE_IMAGE"
done
