# Install, upgrade, remove

Each release's files are on [GitHub](https://github.com/mjh316/forked-super-fast-comp/releases). Or
[build from source](build.md).

The release has binaries for x86-64 (2013+) Linux and, experimental, arm64 Linux, macOS on Apple silicon and x86-64
Windows. The x86-64 `forked-super-fast-comp` needs a CPU with AVX2 and BMI2: Intel Haswell (2013) or AMD Excavator,
or newer; the arm64 Linux one, the LSE atomics (ARMv8.1: Cortex-A55 or A76, Neoverse N1, Graviton2, Raspberry Pi 5,
or newer).

```sh
file=forked-super-fast-comp-x64-linux   # or -a64-linux, -a64-macos
mkdir -p ~/.forked-super-fast-comp/bin && cd ~/.forked-super-fast-comp/bin
curl -fL https://github.com/mjh316/forked-super-fast-comp/releases/latest/download/$file -o forked-super-fast-comp
chmod +x forked-super-fast-comp   # then add ~/.forked-super-fast-comp/bin to your PATH
```

On Windows, download `forked-super-fast-comp-x64-windows`, name it `forked-super-fast-comp.exe` and put its directory on
your `PATH`.

Until this fork has a release, there is nothing to download: build from source.

```sh
forked-super-fast-comp upgrade   # the newest release (forked-super-fast-comp upgrade 0.5.0: that version)
```

```sh
rm -rf ~/.forked-super-fast-comp ~/.cache/forked-super-fast-comp   # remove forked-super-fast-comp and its compile cache
```

The cache is in `$FORKED_SUPER_FAST_COMP_CACHE_DIR` when that is set, else in `$XDG_CACHE_HOME/forked-super-fast-comp`
when that is.
