#!/usr/bin/env bash
# Usage: tests/driver.sh <forked-super-fast-comp>: checks of options and warnings, by issue number.
set -u
cc=$(realpath "$1") || exit 2
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cd "$tmp" || exit 2
exec < /dev/null
export FORKED_SUPER_FAST_COMP_NOCACHE=1
pass=0 fail=0
check() { if [ "$2" = "$3" ]; then pass=$((pass + 1)); else echo "FAIL $1: expected '$3', got '$2'"; fail=$((fail + 1)); fi; }
printf 'int main() { unsigned u = 5; int n{u}; return n - 5; }\n' > narrow.cpp
"$cc" narrow.cpp -o narrow 2> log; check 45-default $? 0
"$cc" -fstrict-std narrow.cpp -o narrow 2> log; check 45-strict $? 1
printf 'struct P { int a; int b; };\nint main() { P p{.b = 1, .a = 2}; return p.a - 2; }\n' > order.cpp
"$cc" --color=never -fsyntax-only order.cpp 2> log; check 45-designators "$(grep -c 'Wreorder-init-list' log)" 1
printf 'constexpr int pick(int n) { if (n > 0) return n; }\nconstexpr int v = pick(0);\nint main() { return v; }\n' > off_end.cpp
"$cc" --color=never -fsyntax-only off_end.cpp 2> log; check 45-constexpr "$(grep -c 'Wconstexpr-off-end' log)" 1
for h in bit charconv expected filesystem format ranges span ftl/sha256.h; do echo "#include <$h>"; done > inc.cpp
echo 'int main() { return 0; }' >> inc.cpp
"$cc" -std=c++23 -Winclude --color=never -fsyntax-only inc.cpp 2> log; check 66 "$(grep -c 'unused include <' log)" 8
{
    printf '#include <cstddef>\n#include <string_view>\nstd::size_t caller(std::string_view s);\nint main() { return caller("ab") == 0; }\n'
    for i in $(seq 450); do echo "int pad$i(int x) { return x + $i; }"; done
    printf 'std::size_t helper(std::string_view s) {\n    std::size_t a = 0;\n    for (char c : s) {\n        switch (c) {\n'
    k=5; for c in a b c d e f g h i j k l m n o p q; do echo "        case '$c': a = (a * $k) ^ (a >> $((k % 7 + 1))); if (a % $k == 1) a += $k; break;"; k=$((k + 6)); done
    printf '        default: a += c; break;\n        }\n    }\n    return a;\n}\n'
    printf 'std::size_t caller(std::string_view s) {\n    std::size_t t = 0;\n    for (std::size_t i = 0; i < s.size(); ++i) {\n        t += helper(s.substr(i)); // call\n        t ^= helper(s.substr(0, i));\n    }\n    return t;\n}\n'
} > perf.cpp
"$cc" -O2 -Wperf --color=never perf.cpp -o perf 2> log
check 67 "$(sed -n 's/^perf.cpp:\([0-9]*\):.* not inlined.*/\1/p' log | head -1)" "$(grep -n '// call' perf.cpp | cut -d: -f1)"
printf '#include <iostream>\n\nint main(int argc, char** argv) {\n    std::cout << (argc > 1 ? argv[0] : "v=") << 7 << std::endl;\n    return 0;\n}\n' > facts.cpp
"$cc" -O3 --facts=facts.json facts.cpp -o facts 2> log
check 68 "$(grep -o '"at": *"[^"]*"' facts.json | sed 's/.*:\([0-9]*\)"/\1/' | awk '$1 > 6' | wc -l)" 0
printf 'int tp(int x) {\n    return x * 3;\n    return -1;\n}\n' > tp.c
printf 'int tp(int x);\nint main(void) { return tp(7) - 21; }\n' > use.c
"$cc" -c -w tp.c -o tp.o 2> log
"$cc" -Wall -Werror use.c tp.o -o use 2> log && ./use; check 73-object $? 0
"$cc" -Wall -Werror use.c tp.c -o use 2> log; check 73-source $? 1
printf 'constexpr int limit = 0;\nstruct M {\n    bool a = false;\n    int n = limit;\n    bool b = false;\n};\nint main() { return sizeof(M) - 12; }\n' > pad.cpp
"$cc" -Wpadding --color=never -fsyntax-only pad.cpp 2> log; check 74 "$(grep -c 'no fix-it' log)" 0
printf '#include <stdio.h>\nint tp(int x);\nint main(int n, char** v) { printf("%%d %%d %%s", tp(1), n, n > 1 ? v[1] : ""); return 0; }\n' > args.c
"$cc" --diff-opt args.c tp.o > out 2> log; check 75-diff-opt $? 0
check 75-run "$("$cc" run args.c tp.o -- foo 2> log)" "3 2 foo"
echo "$pass passed, $fail failed"
[ $fail -eq 0 ]
