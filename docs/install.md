# Install, upgrade, remove

Each release's files are under `https://github.com/mjh316/forked-super-fast-comp/releases/<version>/`. Or
[build from source](build.md).

The release has binaries for x86-64 (2013+) Linux and, experimental, arm64 Linux and macOS on Apple silicon. The
x86-64 `forked-super-fast-comp` needs a CPU with AVX2 and BMI2: Intel Haswell (2013) or AMD Excavator, or newer; the
arm64 Linux one, the LSE atomics (ARMv8.1: Cortex-A55 or A76, Neoverse N1, Graviton2, Raspberry Pi 5, or newer).

```sh
curl -fsSL https://ftlc.sh | bash   # install the newest release in ~/.forked-super-fast-comp/bin
```

```sh
forked-super-fast-comp upgrade   # the newest release (forked-super-fast-comp upgrade 0.4.23: that version)
```

```sh
rm -rf ~/.forked-super-fast-comp ~/.cache/forked-super-fast-comp   # remove forked-super-fast-comp and its compile cache
```
