#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
stack() { docker compose -p stagerush-load -f compose.load.yaml "$@"; }
trap 'stack down' EXIT
stack up --build --force-recreate --abort-on-container-exit --exit-code-from k6
