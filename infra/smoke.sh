#!/bin/sh
set -eu
image=${1:?Expected local image tag}
docker run --rm --read-only --network none --cap-drop ALL --security-opt no-new-privileges "$image" validate --config /etc/caddy/Caddyfile
id=$(docker run --rm -d --read-only --cap-drop ALL --security-opt no-new-privileges -p 127.0.0.1::8080 "$image")
trap 'docker stop "$id" >/dev/null' EXIT
url="http://$(docker port "$id" 8080/tcp)/"
html=$(curl --retry 5 --retry-connrefused -fsS "$url")
printf '%s\n' "$html" | grep -F 'Jakub Zeman' >/dev/null
headers=$(curl -fsSI "$url")
echo "$headers" | grep -iq "^content-security-policy: default-src 'none'"
echo "$headers" | grep -iq "^x-content-type-options: nosniff"
test "$(curl -s -o /dev/null -w '%{http_code}' "${url}.env")" = 404
test "$(docker inspect -f "{{.Config.User}}" "$id")" = 10001:10001
docker exec "$id" /caddy health
