#!/bin/sh
# Makes the lighter copies the site loads in grids, covers and the home:
# for every photo in images/<folder>/ (drive/ and archive/ excepted), a WebP 320, one
# 640 and one 1280 pixels wide, in images/<folder>/320/, 640/ and 1280/.
# The originals are still used full screen. Photos narrower than a size get
# no copy at that size. Run it again after adding photos: only new or
# changed photos are converted.
#
# Needs cwebp (macOS: brew install webp) and sips (built into macOS).
set -e
cd "$(dirname "$0")/../images"

for dir in */; do
  dir=${dir%/}
  [ "$dir" = drive ] && continue
  [ "$dir" = archive ] && continue
  for src in "$dir"/*.jpg "$dir"/*.jpeg "$dir"/*.png; do
    [ -f "$src" ] || continue
    name=$(basename "${src%.*}")
    width=$(sips -g pixelWidth "$src" | awk '/pixelWidth/ { print $2 }')
    for size in 320 640 1280; do
      [ "$width" -gt "$size" ] || continue
      out="$dir/$size/$name.webp"
      if [ ! -f "$out" ] || [ "$src" -nt "$out" ]; then
        mkdir -p "$dir/$size"
        cwebp -quiet -q 78 -resize "$size" 0 -metadata icc "$src" -o "$out"
        echo "$out"
      fi
    done
  done
done
