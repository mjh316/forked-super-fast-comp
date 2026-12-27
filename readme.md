# forked-super-fast-comp

forked-super-fast-comp is a fast C23 and C++23 compiler with its own runtime and library. It is a modified version
of FTLC by [Rysana, Inc.](https://rysana.com/ftlc)
([source](https://github.com/rysana-os/ftlc)), and is not made or endorsed by Rysana.

- Zero dependencies; static executables for x86-64 Linux (best support), arm64 Linux, macOS,
  Windows and WebAssembly (WASI).
- Optimizes by default and compiles on all cores, direct to machine code.
- Clear diagnostics with auto-fixes, built-in lints, and JSON form for tools.
- Make it your own: [plugins](docs/plugins.md) fuse into the compiler and run at native speed.
  They can read files, check types, generate code, and add syntax and errors of their own.

## Install

Download a binary from the [releases](https://github.com/mjh316/forked-super-fast-comp/releases), as
[install](docs/install.md) shows, or [build from source](docs/build.md). Until this fork has a release, build from
source.

## More

- Docs: [start here](docs/start-here.md)
- Maintainers: [merging upstream versions](docs/upstream.md)
- News: [GitHub releases](https://github.com/mjh316/forked-super-fast-comp/releases)
- Issues: [GitHub issues](https://github.com/mjh316/forked-super-fast-comp/issues)

## License

MIT, with a runtime exception: programs you compile with forked-super-fast-comp are yours. A few math routines are
from LLVM and Arm, under Apache 2.0 with LLVM exceptions ([LICENSE](LICENSE)).

FTLC and its logo are trademarks of Rysana, Inc., which asks that a modified version have a different name: this
one does.
