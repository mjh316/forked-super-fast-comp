#!/usr/bin/env bash
# Usage: tools/checksums.sh: writes checksums.txt for this source, after tests/bootstrap.sh. Any change in src/ changes it.
# Builds the compiler for each target that checksums.txt names, as docs/build.md and the release workflow do.
set -euo pipefail
cd "$(dirname "$0")/.."
export FORKED_SUPER_FAST_COMP_NOCACHE=1
flags="-std=c++23 -O3 -Wall -Wextra -Wno-unused-parameter"
one() { # target
    local target=$1 gen=build/gen/$1 arch=${1%%-*} os=${1#*-} hosted=
    local defines="-DFTL_ARCH_${arch^^} -DFTL_OS_${os^^}"
    if [ "$target" = a64-linux ]; then hosted=-fsigned-char; fi
    build/mkembed src "$gen" "$target"
    build/stage2 $flags $defines -Isrc -I"$gen" src/tools/mkimage.cpp -o "build/mkimage-$target"
    "build/mkimage-$target" "$gen/libimage.bin" "$gen/libimage_embed.cpp"
    build/stage2 $flags $defines -Isrc -I"$gen" src/unity.cpp -static -o "build/cross-$target"
    mkdir -p "build/$target"
    "build/cross-$target" $flags $hosted $defines -Isrc -I"$gen" src/unity.cpp -o "build/$target/forked-super-fast-comp"
}
pids=()
while read -r _ name; do
    target=${name#forked-super-fast-comp-}
    [ "$target" = x64-linux ] || { one "$target" > "build/$target.log" 2>&1 & pids+=($!); }
done < checksums.txt
for p in "${pids[@]}"; do wait "$p" || { echo "a target failed: see build/*.log" >&2; exit 1; }; done
while read -r _ name; do
    target=${name#forked-super-fast-comp-} file=build/$target/forked-super-fast-comp
    [ "$target" = x64-linux ] && file=build/stage2
    echo "$(sha256sum < "$file" | cut -d' ' -f1)  $name"
done < checksums.txt > build/checksums.txt
cp build/checksums.txt checksums.txt; cat checksums.txt
