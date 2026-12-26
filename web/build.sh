#!/usr/bin/env bash
# Builds web/ftlc.wasm, the compiler this page runs, with an installed ftlc (FTLC=path to pick one).
set -euo pipefail
cd "$(dirname "$0")/.."
ftlc=${FTLC:-ftlc} target=wasm32-wasi build=${BUILD:-build/web}
flags="-std=c++23 -O3 -w -DFTL_ARCH_WASM32 -DFTL_OS_WASI -Isrc -I$build/gen"
mkdir -p "$build/gen"
"$ftlc" -std=c++23 -O3 src/tools/mkembed.cpp -o "$build/mkembed"
"$build/mkembed" src "$build/gen" $target
"$ftlc" $flags src/tools/mkimage.cpp -o "$build/mkimage"
"$build/mkimage" "$build/gen/libimage.bin" "$build/gen/libimage_embed.cpp"
"$ftlc" $flags src/unity.cpp -static -o "$build/cross"
"$build/cross" $flags src/unity.cpp -o web/ftlc.wasm
ls -l web/ftlc.wasm
