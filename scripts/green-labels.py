#!/usr/bin/env python3
"""Traefik labels for the green container of a blue/green deploy.

Reads `docker compose config --format json` on stdin and prints, one per
line, the `--label k=v` pairs of the given service with every router, service
and middleware the app defines renamed `<name>-green`, plus a high priority so
Traefik prefers green while both run. The first line is the app port.
"""

import json
import re
import sys

app = sys.argv[1]
svc = json.load(sys.stdin)["services"][app]
labels = {k: str(v) for k, v in (svc.get("labels") or {}).items() if k.startswith("traefik.")}

# Names this app defines (routers, services, middlewares); anything else,
# like a middleware Traefik itself provides, keeps its name.
owned = set()
for key in labels:
    m = re.match(r"traefik\.http\.(routers|services|middlewares)\.([^.]+)\.", key)
    if m:
        owned.add(m.group(2))


def rename(text):
    for name in sorted(owned, key=len, reverse=True):
        text = re.sub(rf"(?<![\w-]){re.escape(name)}(?![\w-])", f"{name}-green", text)
    return text


port = next(v for k, v in labels.items() if k.endswith(".loadbalancer.server.port"))
routers = {m.group(1) for k in labels if (m := re.match(r"traefik\.http\.routers\.([^.]+)\.", k))}

print(port)
for key, value in labels.items():
    # Only references to owned names are renamed in values; a Host rule that
    # happens to contain the app name must stay as it is.
    if key.endswith(".service") or key.endswith(".middlewares"):
        value = rename(value)
    print(f"{rename(key)}={value}")
for router in routers:
    print(f"traefik.http.routers.{router}-green.priority=1000")
