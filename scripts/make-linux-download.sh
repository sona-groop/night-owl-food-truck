#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (C) 2026 Carol and Josh (jhdrummer3).
# Builds the Linux download for a release: dist/NightOwlFoodTruck-Linux.tar.gz
# dist/NightOwlFoodTruck-Linux-Installer.sh, and the web version, dist/NightOwlFoodTruck-Web.zip.
#   bash scripts/make-linux-download.sh [TAG]     (default: the newest tag)
# The download holds the app's code from TAG. The starter "night-owl-food-truck" at the top runs it.
set -euo pipefail
cd "$(dirname "$0")/.."
TAG=${1:-$(git describe --tags --abbrev=0)}
OUT=dist; mkdir -p "$OUT"
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
git archive --prefix=NightOwlFoodTruck/ "$TAG" | tar x -C "$W"
# Only the starter and the .sh scripts may be marked as programs.
find "$W/NightOwlFoodTruck" -type f -exec chmod a-x {} +
chmod +x "$W/NightOwlFoodTruck/night-owl-food-truck" "$W/NightOwlFoodTruck"/scripts/*.sh
tar czf "$OUT/NightOwlFoodTruck-Linux.tar.gz" --owner=0 --group=0 --sort=name -C "$W" NightOwlFoodTruck
cp scripts/linux-installer.sh "$OUT/NightOwlFoodTruck-Linux-Installer.sh"
(cd "$W/NightOwlFoodTruck/www" && zip -qr - .) > "$OUT/NightOwlFoodTruck-Web.zip"
echo "Made $OUT/NightOwlFoodTruck-Web.zip, $OUT/NightOwlFoodTruck-Linux.tar.gz and $OUT/NightOwlFoodTruck-Linux-Installer.sh from $TAG."
