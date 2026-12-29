#!/bin/sh
set -eu

IOS_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO_DIR=$(CDPATH= cd -- "$IOS_DIR/.." && pwd)
RESOURCE_DIR="$IOS_DIR/Resources"

mkdir -p "$RESOURCE_DIR"
cp "$REPO_DIR/index.html" "$REPO_DIR/styles.css" "$REPO_DIR/app.js" "$RESOURCE_DIR/"
printf 'Prepared bundled web catalog in %s\n' "$RESOURCE_DIR"
