# Changes

## 0.5.0 (not released yet; the first version of this fork)

- The fork has its own name, forked-super-fast-comp: the command, the messages, `~/.forked-super-fast-comp`,
  `~/.cache/forked-super-fast-comp` and the environment variables (`FTLC_CACHE` is
  `FORKED_SUPER_FAST_COMP_CACHE`, and so on; the old ones are not read). `upgrade` gets this fork's releases, not
  Rysana's. The key `ftlc_facts` of `--facts` is `forked_super_fast_comp_facts`.
- Programs can test for `__FORKED_SUPER_FAST_COMP__`. `__FTLC__`, `__FTLC_LOAD__`, `__has_ftlc_plugin` and `FTLC_PLUGIN`
  still work, so code written for FTLC does too.
- Everything in FTLC 0.4.27, and fixes for most of the issues that were open in rysana-os/ftlc on 2026-12-26: wrong code (8, 57), valid C and C++ that was
  rejected, missing headers and macros, diagnostics, and slow code (2, 56, 69, 70, 71). `tests/issues` and
  `tests/driver.sh` name their cases by issue. Not covered: what only arm64 or macOS shows (3, 4, 59, parts of 60, 72
  and 77), and 34 (intended).
- `web/` is a page that compiles and runs C and C++ in the browser, with this compiler built for wasm32. On WASI,
  `TIOCGWINSZ` on a terminal reads `COLUMNS` and `LINES`.
- Boost (Hana, MultiIndex, JSON, Beast, Multiprecision, Xpressive) and range-v3 build.
- Several files that spell out the same class, enumeration or template share it, as the one-definition rule allows.
- `alignas` on a bit-field is an error.
- `std::map`, `std::set` and the multi versions with number, enum or pointer keys take a page that fits their size
  while they have at most 6 entries, not 512 bytes: programs with many tiny maps are faster and use less memory.

The versions below are Rysana's releases of FTLC, before this fork.

## 0.4.27 (2026-12-27)

- An executable for x64-windows.
- Various bug fixes and performance improvements.

## 0.4.26 (2026-12-26)

- Various bug fixes and performance improvements.

## 0.4.25 (2026-12-26)

- Various bug fixes and performance improvements.

## 0.4.24 (2026-12-26)

- Various bug fixes and performance improvements.

## 0.4.23 (2026-12-26)

- Executables for a64-linux and a64-macos.
- Various bug fixes and performance improvements.

## 0.4.22 (2026-12-25)

The first release.

- A C23 and C++23 compiler with its own C and C++ libraries, in one static binary.
- C23 with GNU extensions by default; C99, C11 and C17 with `-std=`. C++23; older `-std=c++` values compile as
  C++23.
- x86-64 Linux; arm64 Linux, macOS, Windows and WebAssembly (WASI) are experimental and built from source.
