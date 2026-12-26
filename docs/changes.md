# Changes

## Unreleased (this fork)

- Fixes for most of the issues open in rysana-os/ftlc on 2026-12-26: wrong code (8, 57), valid C and C++ that was
  rejected, missing headers and macros, diagnostics, and slow code (2, 56, 71). `tests/issues` and
  `tests/driver.sh` name their cases by issue. Not covered: what only arm64 or macOS shows (3, 4, 59, parts of 60, 72
  and 77), and 34 (intended).
- Unions with array members (11), a leak in `std::visit` (12), the address of a static member as a template argument
  (61), and functions called through a pointer to code made at run time (62).
- Small programs that use Boost's Hana, MultiIndex, JSON, Beast, Multiprecision and Xpressive, or range-v3, build and
  run; the libraries' own test suites have not been tried.
- Several files that spell out the same class, enumeration or template share it, as the one-definition rule allows.
- `alignas` on a bit-field, designators out of declaration order in C++, and a constant expression whose function ends
  without a value are errors; with `-fstrict-std`, so is a narrowing conversion in braces.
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
