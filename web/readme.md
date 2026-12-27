# FTLC in the browser

A page that compiles and runs C and C++ with FTLC itself, built as `ftlc-wasm32-wasi`. No server side.

```sh
web/build.sh                              # writes web/ftlc.wasm (needs an installed ftlc; FTLC=path picks one)
python3 -m http.server -d web             # then open http://localhost:8000
```

- `wasi.js`: WASI preview 1 over an in-memory file system. `worker.js`: runs one module per worker.
- `terminal.js`: a truecolor terminal on a canvas, for programs that move the cursor or use the alternate screen.
  `TIOCGWINSZ` reports the size picked on the page. Stop ends the worker: the program's signal handlers do not run.
- No threads: `pthread_create` returns `EAGAIN` and `std::thread` throws. See [the target's page](../docs/targets/wasm.md).
- `ftlc.wasm` is about 22 MB, 7 MB with gzip: serve it compressed.
