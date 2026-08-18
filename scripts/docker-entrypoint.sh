#!/bin/sh
set -e

echo "Running database migrations..."
node ./scripts/run-migrate.mjs

echo "Starting Moment..."
exec node server.js
