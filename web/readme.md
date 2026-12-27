# forked-super-fast-comp in the browser

A page that compiles and runs C and C++ with forked-super-fast-comp itself, built as `forked-super-fast-comp-wasm32-wasi`. No server side.

```sh
web/build.sh                              # writes web/forked-super-fast-comp.wasm; COMPILER=path picks the compiler to build with
python3 -m http.server -d web             # then open http://localhost:8000
```

- `examples.js`: the programs under Example. A link ending in `#blackhole` or `#jellyfish` opens that one and runs it.
- `wasi.js`: WASI preview 1 over an in-memory file system. `worker.js`: runs one module per worker.
- `terminal.js`: a truecolor terminal on a canvas, for programs that move the cursor or use the alternate screen.
  `TIOCGWINSZ` reports the size picked on the page. Stop ends the worker: the program's signal handlers do not run.
- No threads: `pthread_create` returns `EAGAIN` and `std::thread` throws. See [the target's page](../docs/targets/wasm.md).
- `forked-super-fast-comp.wasm` is about 22 MB, 7 MB with gzip: serve it compressed.

To publish it, put `index.html`, the `.js` files, `forked-super-fast-comp.wasm` and `LICENSE` on any static host. The
public page is the `gh-pages` branch, which holds just those files.
