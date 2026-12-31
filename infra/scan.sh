#!/bin/sh
set -eu
scanner=aquasec/trivy@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36
tmp=$(mktemp -d)
trap 'rm -f "$tmp/site.tar"; rmdir "$tmp"' EXIT
# Pass the image archive to Trivy without giving it control of the Docker daemon.
docker save -o "$tmp/site.tar" "${1:?Expected local image tag}"
docker run --rm --network none -v "$PWD:/src:ro" "$scanner" fs --scanners secret --skip-dirs node_modules --skip-dirs .git --skip-dirs secrets --exit-code 1 /src
docker run --rm -v "$tmp:/scan:ro" "$scanner" image --input /scan/site.tar --no-progress --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1
