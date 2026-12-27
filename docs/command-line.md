# Command line

```sh
forked-super-fast-comp [options] <file.c|file.cpp|file.o>...
forked-super-fast-comp run [options] <file> [args]...      # several files: forked-super-fast-comp run <files>... -- [args]...
forked-super-fast-comp upgrade [<version>] [--check] [--force]
forked-super-fast-comp help [<topic>]
```

Options follow GCC's spelling, so most build systems work with
`CC=forked-super-fast-comp CXX=forked-super-fast-comp`. `forked-super-fast-comp help all` lists the main ones.

## Output

```sh
forked-super-fast-comp -o app main.c util.c   # a static executable (default name: a.out)
forked-super-fast-comp -c util.c              # an object, for a later forked-super-fast-comp link only
forked-super-fast-comp -S main.c              # writes main.s, an assembly listing for reading (needs objdump)
forked-super-fast-comp -E main.c              # preprocess only
forked-super-fast-comp -MD -MF dep.d main.c   # make dependencies (also -MMD -MT -MP)
```

`-lm`, `-lpthread`, `-lstdc++` need nothing; any other library: add its sources.

An object file (`-c`) and an archive of them hold the source text, absolute paths and the `-D` definitions: treat
them as source; only `forked-super-fast-comp` can link them. To share a program without its source, ship the linked
executable.

## Speed

```sh
forked-super-fast-comp main.c                 # optimized: -O3 is the default
forked-super-fast-comp -O0 main.c             # no optimization; -g alone also picks -O0
forked-super-fast-comp -Os main.c             # smaller code
forked-super-fast-comp -j 8 main.c            # threads (default: one per core)
forked-super-fast-comp --cache main.c         # reuse unchanged compiles (FORKED_SUPER_FAST_COMP_CACHE=1: always)
forked-super-fast-comp --pgo-train='{exe} input.txt' main.c   # profile-guided, in one step
forked-super-fast-comp --diff-opt main.c      # run at -O0 and -O3 and compare the output
forked-super-fast-comp --facts=facts.json main.c   # what the optimizer did, as JSON
```

`-g` adds debug information. On x86-64 Linux at `-O0`, gdb stops at a function or a `file:line`, `bt` shows
names and lines, and locals, arguments and class members print; library types such as `std::string` show their
raw fields.

`--facts=<file>` writes one JSON object, `{"forked_super_fast_comp_facts": 1, "opt": 3, "functions": [...]}`, with
an entry for each function in the program: its `name`, where it is defined (`at`, as `file:line`), its size before
and after optimization (`ir_before`, `ir_after`) and in machine code (`code_bytes`), the calls it inlined
(`inlined`), the calls left and why each was not inlined (`calls`, e.g.
`"callee too large (76 > 60 IR instructions)"`), its loops and whether each was vectorized, or why not (`loops`),
and whether it may throw, allocate or make a system call (`may_throw`, `allocates`, `syscall`: `null`, or the call
or instruction that does). `runtime` is `true` for the standard library's own functions. The program is the same as
without `--facts`. The file is written at the link: with `-c` there is nothing to write.

## Language and target

```sh
forked-super-fast-comp -std=c17 main.c                    # C standard (default gnu23)
forked-super-fast-comp -std=c++26 main.cpp                # C++ is C++23; c++26 adds contracts
forked-super-fast-comp -I inc -D NAME=1 main.c            # headers from inc; define NAME as 1
forked-super-fast-comp -march=x86-64 main.c               # any x86-64 CPU (default: haswell)
forked-super-fast-comp -fsanitize=undefined main.c        # check for undefined behavior at run time
```

## Warnings and diagnostics

```sh
forked-super-fast-comp -Wall -Wextra main.c       # more warnings
forked-super-fast-comp -Wno-sign-compare main.c   # one warning off, by the [-W...] name it prints
forked-super-fast-comp -Werror main.c             # warnings as errors
forked-super-fast-comp --fix main.c               # apply the suggested fixes, build nothing (--fix-dry-run: a diff)
forked-super-fast-comp --diagnostics-format=json main.c   # one JSON object per diagnostic
```

See [diagnostics](diagnostics.md).

## Other commands

```sh
forked-super-fast-comp upgrade                    # install the newest release (x86-64 or arm64 Linux, macOS on Apple silicon)
forked-super-fast-comp upgrade --check            # only say whether there is one
```

`forked-super-fast-comp upgrade <version>` installs that release, newer or older. `--force` reinstalls this version,
or installs the latest release when it is older than this one.
