#!/usr/bin/env python3
"""Traefik labels for the green container of a blue/green deploy.

Reads `docker compose config --format json` on stdin and prints, one per
line, the `--label k=v` pairs of the given service with its routers, service
and middlewares renamed `<app>-green-*`, plus a high priority so Traefik
prefers green while both run. The first line is the app port.
"""

import json
import sys

app = sys.argv[1]
svc = json.load(sys.stdin)["services"][app]
labels = svc.get("labels") or {}
port = labels[f"traefik.http.services.{app}-service.loadbalancer.server.port"]

renames = {
    f"{app}-https": f"{app}-green-https",
    f"{app}-http": f"{app}-green-http",
    f"{app}-service": f"{app}-green-service",
    f"{app}-retry": f"{app}-green-retry",
}


def rename(text):
    # Longest first, so `-https` is not half-matched by `-http`.
    for old, new in sorted(renames.items(), key=lambda kv: -len(kv[0])):
        text = text.replace(old, new)
    return text


print(port)
for key, value in labels.items():
    if key.startswith("traefik."):
        print(f"{rename(key)}={rename(str(value))}")
print(f"traefik.http.routers.{app}-green-https.priority=1000")
print(f"traefik.http.routers.{app}-green-http.priority=1000")
