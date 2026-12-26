# Changes

## Unreleased (this fork)

- Fixes for the open issues of rysana-os/ftlc up to 77: wrong code (8, 57), valid C and C++ that was rejected, missing
  headers and macros, diagnostics, and slow code (56, 69, 70, 71). `tests/issues` has a case for each by its number.
- Boost (Hana, MultiIndex, JSON, Beast, Multiprecision, Xpressive) and range-v3 build.
- Several files that spell out the same class, enumeration or template share it, as the one-definition rule allows.
- `alignas` on a bit-field, designators out of declaration order in C++, and a constant expression whose function ends
  without a value are errors.
- Warnings of a source file already compiled to an object are not repeated when it is linked.

## 0.4.23 (2026-12-26)

- Executables for a64-linux and a64-macos.
- Various bug fixes and performance improvements.

## 0.4.22 (2026-12-25)

The first release.

- A C23 and C++23 compiler with its own C and C++ libraries, in one static binary.
- C23 with GNU extensions by default; C99, C11 and C17 with `-std=`. C++23; older `-std=c++` values compile as
  C++23.
- x86-64 Linux; arm64 Linux, macOS, Windows and WebAssembly (WASI) are experimental and built from source.

News and later releases: https://rysana.com/ftlc/news
