# Start here

## Install

```sh
curl -fsSL https://ftlc.sh | bash
```

If the script prints an `export PATH=...` line, add it to `~/.bashrc` or `~/.zshrc`.

## First compile

```
$ cat hello.c
#include <stdio.h>
int main(void) { printf("hello\n"); }
$ forked-super-fast-comp hello.c
$ ./a.out
hello
```

C++ is the same: `forked-super-fast-comp -o app main.cpp util.cpp`.

## Run a file directly

```sh
forked-super-fast-comp run prog.c arg1 arg2
```

This compiles and runs it; an unchanged file is not compiled again. A file whose first line is
`#!/usr/bin/env -S forked-super-fast-comp run` runs as a script.

## Three things to know

- `forked-super-fast-comp` optimizes by default (as `-O3`). Use `-O0` (or `-g` alone) for a debug build.
- The output is a static executable with forked-super-fast-comp's C and C++ libraries built in.
  forked-super-fast-comp does not link prebuilt libraries: compile a dependency from its sources on the same command
  line (`-lm` and `-lpthread` need nothing).
- On x86-64 the programs it builds target Haswell (2013) by default: add `-march=x86-64` to run them on any
  x86-64 CPU.

## Next

- [Command line](command-line.md)
- [How forked-super-fast-comp differs from GCC and Clang](differences.md): read before porting a project.
- [Diagnostics, warnings and fixes](diagnostics.md)
- [Library additions](library.md): forked-super-fast-comp's own headers and names, beyond the standard.
- [Targets](targets.md), [plugins](plugins.md), [install, upgrade, remove](install.md), [build from source](build.md)
- [For coding agents](agents.md), [changes](changes.md)
