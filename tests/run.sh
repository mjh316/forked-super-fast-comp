#!/usr/bin/env bash
# Usage: tests/run.sh <ftlc>
# tests/ok/*.cpp must compile and exit 0 at -O0 and -O3; so must tests/multi/<case>/*.cpp,
# each case one program, with its files in either order. tests/reject/*.cpp must fail to compile, with an error that
# contains the text after "// error: " on the first line. CXX=g++ tests/run.sh --check runs the same cases through
# another compiler (only whether each reject case fails, not its message).
set -u
cd "$(dirname "$0")" || exit 2
[ $# -eq 1 ] || { echo "usage: tests/run.sh <ftlc>|--check" >&2; exit 2; }
check=0 cc=$1
if [ "$1" = --check ]; then check=1 cc=${CXX:-g++}; else cc=$(cd "$OLDPWD" && realpath "$1") || exit 2; fi
export FTLC_NOCACHE=1
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
pass=0 fail=0
bad() { echo "FAIL $1: $2"; sed 's/^/    /' "$tmp/log" | head -8; fail=$((fail + 1)); }
for f in ok/*.cpp; do
    for o in -O0 -O3; do
        if ! $cc -std=c++23 $o "$f" -o "$tmp/a.out" > "$tmp/log" 2>&1; then bad "$f $o" "does not compile"; continue; fi
        timeout 20 "$tmp/a.out" > "$tmp/log" 2>&1; code=$?
        if [ $code -ne 0 ]; then bad "$f $o" "exit code $code"; else pass=$((pass + 1)); fi
    done
done
for d in multi/*/; do
    for order in "" -r; do
        files=$(ls "$d"*.cpp | sort $order)
        for o in -O0 -O3; do
            if ! $cc -std=c++23 $o $files -o "$tmp/a.out" > "$tmp/log" 2>&1; then bad "$d $order $o" "does not compile"; continue; fi
            timeout 20 "$tmp/a.out" > "$tmp/log" 2>&1; code=$?
            if [ $code -ne 0 ]; then bad "$d $order $o" "exit code $code"; else pass=$((pass + 1)); fi
        done
    done
done
for f in reject/*.cpp; do
    want=$(sed -n '1s,^// error: ,,p' "$f")
    if $cc -std=c++23 "$f" -o "$tmp/a.out" > "$tmp/log" 2>&1; then bad "$f" "compiles, but must not"
    elif [ $check = 0 ] && ! grep 'error:' "$tmp/log" | grep -qF -- "$want"; then bad "$f" "another error than '$want'"
    else pass=$((pass + 1)); fi
done
echo "$pass passed, $fail failed"
[ $fail -eq 0 ]
