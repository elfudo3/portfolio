// The origin needs only static files, response headers and compression.
package main

import (
	"net/http"
	"os"
	"time"

	caddycmd "github.com/caddyserver/caddy/v2/cmd"
	_ "github.com/caddyserver/caddy/v2/modules/caddyhttp/encode/gzip"
	_ "github.com/caddyserver/caddy/v2/modules/caddyhttp/encode/zstd"
	_ "github.com/caddyserver/caddy/v2/modules/caddyhttp/fileserver"
	_ "github.com/caddyserver/caddy/v2/modules/caddyhttp/headers"
)

func main() {
	if len(os.Args) == 2 && os.Args[1] == "health" {
		client := http.Client{Timeout: 2 * time.Second}
		res, err := client.Head("http://127.0.0.1:8080/")
		if err != nil || res.StatusCode != http.StatusOK {
			os.Exit(1)
		}
		res.Body.Close()
		return
	}
	caddycmd.Main()
}
