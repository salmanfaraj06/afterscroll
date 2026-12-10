#!/bin/bash
# shot.sh <html> <w> <h> <out.png> [transparent]
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
bg=""; [ "$5" = "t" ] && bg="--default-background-color=00000000"
d=$(dirname "$1"); cd "$d"
tmp="$(mktemp -u /private/tmp/claude-501/s/154105272316/scratchpad/lab/shotXXXX).png"
"$CH" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --allow-file-access-from-files $bg --window-size=$2,$3 --virtual-time-budget=3000 --screenshot="$tmp" "file://$(cd "$d"; pwd)/$(basename "$1")" >/dev/null 2>&1
mkdir -p "$(dirname "$4")"; mv "$tmp" "$4"
