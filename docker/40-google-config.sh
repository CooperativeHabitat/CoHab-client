#!/bin/sh
set -eu

client_id=${GOOGLE_CLIENT_ID:-}
case "$client_id" in
  *[!A-Za-z0-9._-]*)
    echo 'Invalid GOOGLE_CLIENT_ID' >&2
    exit 1
    ;;
esac
printf '{"clientId":"%s"}\n' "$client_id" > /usr/share/nginx/html/google-config.json
