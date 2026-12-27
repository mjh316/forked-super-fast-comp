# MIT License, see LICENSE
# Copyright (c) 2026 Rysana, Inc.

# Builds ./forked-super-fast-comp-plugins: forked-super-fast-comp with the plugins listed in plugins/forked_super_fast_comp_plugins.inc (all five when it is missing).
# Usage: sh plugins/build.sh, from any directory. FORKED_SUPER_FAST_COMP names the forked-super-fast-comp to build with (default: forked-super-fast-comp on the PATH).
set -e
comp=$(command -v "${FORKED_SUPER_FAST_COMP:-forked-super-fast-comp}") || { echo "plugins/build.sh: no forked-super-fast-comp: install it or set FORKED_SUPER_FAST_COMP" >&2; exit 1; }
case $comp in /*) ;; *) comp=$PWD/$comp ;; esac
cd "$(dirname "$0")/.."
top=$PWD flags="-std=c++23 -O3" memo=
[ -f plugins/forked_super_fast_comp_plugins.inc ] || printf '#include "%s"\n' data/json.cpp data/csv.cpp data/toml.cpp sql/sql.cpp \
    regex/re.cpp > plugins/forked_super_fast_comp_plugins.inc

# The generated sources, as in docs/build.md.
mkdir -p build/gen
"$comp" $flags src/tools/mkembed.cpp -o build/mkembed && build/mkembed src build/gen
"$comp" $flags -Isrc -Ibuild/gen src/tools/mkimage.cpp -o build/mkimage
build/mkimage build/gen/libimage.bin build/gen/libimage_embed.cpp

build() { "$comp" $flags $memo -DFORKED_SUPER_FAST_COMP_PLUGINS -Isrc -Iplugins -Ibuild/gen src/unity.cpp -static -o forked-super-fast-comp-plugins; }

# The precompiled runtime code that makes forked-super-fast-comp fast: a first build without it compiles src/tools/train and records
# the code, as in docs/build.md. Done again only when src/ changes.
digest=$(cut -d '"' -f 2 build/gen/forked_super_fast_comp_src_digest.h)
if ! grep -q "rtmemo_digest\[\] = \"$digest\"" build/gen/rtmemo.inc 2> /dev/null; then
    build
    rm -rf build/rtmemo && mkdir -p build/rtmemo && n=0
    for f in src/tools/train/*.c src/tools/train/*.cpp; do
        for o in -O0 -O3; do
            n=$((n + 1)) && mkdir -p "build/rtmemo/$n"
            (cd build/rtmemo && FORKED_SUPER_FAST_COMP_RTMEMO_RECORD="$PWD/$n" FORKED_SUPER_FAST_COMP_NOCACHE=1 "$top/forked-super-fast-comp-plugins" $o "$top/$f" \
                -o /dev/null)
        done
    done
    build/mkembed --rtmemo build/rtmemo build/gen
fi
memo=-DFORKED_SUPER_FAST_COMP_RTMEMO_IMAGE=$(sha256sum build/gen/rtmemo.inc | cut -c1-64)
build
./forked-super-fast-comp-plugins --plugins
