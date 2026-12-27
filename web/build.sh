#!/usr/bin/env bash
# Builds web/forked-super-fast-comp.wasm, the compiler this page runs, with an installed forked-super-fast-comp.
# COMPILER=path picks another one; FTLC works too.
set -euo pipefail
cd "$(dirname "$0")/.."
compiler=${COMPILER:-forked-super-fast-comp} target=wasm32-wasi build=${BUILD:-build/web}
flags="-std=c++23 -O3 -w -DFTL_ARCH_WASM32 -DFTL_OS_WASI -Isrc -I$build/gen"
mkdir -p "$build/gen"
"$compiler" -std=c++23 -O3 src/tools/mkembed.cpp -o "$build/mkembed"
"$build/mkembed" src "$build/gen" $target
"$compiler" $flags src/tools/mkimage.cpp -o "$build/mkimage"
"$build/mkimage" "$build/gen/libimage.bin" "$build/gen/libimage_embed.cpp"
"$compiler" $flags src/unity.cpp -static -o "$build/cross"
"$build/cross" $flags src/unity.cpp -o web/forked-super-fast-comp.wasm
ls -l web/forked-super-fast-comp.wasm
