FROM --platform=$BUILDPLATFORM golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa AS builder
WORKDIR /build
COPY infra/main.go infra/go.mod infra/go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod \
    go mod download && go mod verify && cp /go/pkg/mod/github.com/caddyserver/caddy/v2@v2.11.9/LICENSE /CADDY-LICENSE
ARG TARGETARCH
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOARCH=$TARGETARCH go build -mod=readonly -trimpath -ldflags="-s -w" -o /caddy .

FROM scratch
COPY --from=builder /caddy /CADDY-LICENSE /
COPY infra/Caddyfile /etc/caddy/Caddyfile
COPY dist/ /srv/
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD ["/caddy","health"]
ENTRYPOINT ["/caddy"]
CMD ["run","--config","/etc/caddy/Caddyfile"]
