#!/usr/bin/env bash
# Usage: tests/bootstrap.sh <seed forked-super-fast-comp>
# Builds forked-super-fast-comp for x86-64 Linux into build/ as docs/build.md does; it must build itself to the same bytes.
set -euo pipefail
seed=$(realpath "$1"); cd "$(dirname "$0")/.."; top=$PWD
export FORKED_SUPER_FAST_COMP_NOCACHE=1
flags="-std=c++23 -O3 -Wall -Wextra -Wno-unused-parameter"
rm -rf build/gen build/rtmemo; mkdir -p build/gen build/rtmemo
$seed -std=c++23 -O3 src/tools/mkembed.cpp -o build/mkembed; build/mkembed src build/gen
$seed -std=c++23 -O3 -Isrc -Ibuild/gen src/tools/mkimage.cpp -o build/mkimage
build/mkimage build/gen/libimage.bin build/gen/libimage_embed.cpp
$seed $flags -Isrc -Ibuild/gen src/unity.cpp -static -o build/stage1
n=0
for f in src/tools/train/*.c src/tools/train/*.cpp; do for o in -O0 -O3; do
    n=$((n + 1)); mkdir -p "build/rtmemo/$n"
    (cd build/rtmemo && FORKED_SUPER_FAST_COMP_RTMEMO_RECORD="$PWD/$n" "$top/build/stage1" $o "$top/$f" -o /dev/null)
done; done
build/mkembed --rtmemo build/rtmemo build/gen
memo=-DFORKED_SUPER_FAST_COMP_RTMEMO_IMAGE=$(sha256sum build/gen/rtmemo.inc | cut -c1-64)
build/stage1 $flags "$memo" -Isrc -Ibuild/gen src/unity.cpp -static -o build/stage2
build/stage2 $flags "$memo" -Isrc -Ibuild/gen src/unity.cpp -static -o build/stage3
cmp build/stage2 build/stage3
cp build/stage2 build/forked-super-fast-comp
echo "built build/forked-super-fast-comp"
