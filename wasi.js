// WASI preview 1 over an in-memory file system, enough to run the compiler and the programs it builds in a browser worker.
// Files are {data: Uint8Array, size}; directories are {dir: Map}. One preopened directory: "/" (descriptor 3).
const E = { OK: 0, BADF: 8, EXIST: 20, INVAL: 28, ISDIR: 31, NOENT: 44, NOSYS: 52, NOTDIR: 54, NOTEMPTY: 55, SPIPE: 70 };
// Sleeps on a worker's own thread. Without shared memory the only way to wait is to spin.
let bell;
try { bell = new Int32Array(new WebAssembly.Memory({ initial: 1, maximum: 1, shared: true }).buffer); } catch {}
function pause(ms) {
  const end = performance.now() + ms;
  try { if (bell && ms > 0) Atomics.wait(bell, 0, 0, ms); } catch { bell = null; }
  while (performance.now() < end) {}
}
class Exit { constructor(code) { this.code = code; } }

class Wasi {
  // write(fd, bytes) receives stdout and stderr; stdin is a string.
  constructor({ args, env = {}, files = {}, stdin = '', write }) {
    const enc = new TextEncoder();
    this.args = args.map(a => enc.encode(a + '\0'));
    this.env = Object.entries(env).map(([k, v]) => enc.encode(`${k}=${v}\0`));
    this.write = write;
    this.nextIno = 1;
    this.root = this.newDir();
    this.root.dir.set('tmp', this.newDir());
    for (const [name, text] of Object.entries(files)) {
      const parts = name.split('/').filter(Boolean), leaf = parts.pop();
      let d = this.root;
      for (const p of parts) { if (!d.dir.has(p)) d.dir.set(p, this.newDir()); d = d.dir.get(p); }
      const data = typeof text === 'string' ? enc.encode(text) : text;
      d.dir.set(leaf, this.newFile(data));
    }
    const input = this.newFile(enc.encode(stdin));
    this.fds = [{ node: input, pos: 0, tty: true }, { out: 1 }, { out: 2 }, { node: this.root, pos: 0 }];
  }
  newDir() { return { dir: new Map(), ino: this.nextIno++, time: BigInt(Date.now()) * 1000000n }; }
  newFile(data = new Uint8Array(0)) { return { data, size: data.length, ino: this.nextIno++, time: BigInt(Date.now()) * 1000000n }; }
  read(path) {
    const { node } = this.walk(this.root, path);
    return node && node.data ? node.data.slice(0, node.size) : null;
  }
  get view() {
    const b = this.memory.buffer;
    if (!this._v || this._v.buffer !== b) this._v = new DataView(b), this._u = new Uint8Array(b);
    return this._v;
  }
  get bytes() { this.view; return this._u; }
  str(p, n) { return new TextDecoder().decode(this.bytes.subarray(p, p + n)); }
  // The directory that holds the path's last name, that name, and the node there (if any).
  walk(dir, path) {
    const stack = [dir];
    let leaf = '.', node = dir, parent = dir;
    const parts = path.split('/').filter(p => p && p !== '.');
    for (const [i, p] of parts.entries()) {
      if (!node) return { err: E.NOENT };
      if (!node.dir) return { err: E.NOTDIR };
      if (p === '..') { if (stack.length > 1) stack.pop(); node = parent = stack.at(-1); leaf = '.'; continue; }
      parent = node; leaf = p; node = node.dir.get(p);
      if (node && i < parts.length - 1) stack.push(node);
    }
    if (node && !node.dir && path.endsWith('/')) return { err: E.NOTDIR };
    return { parent, leaf, node };
  }
  at(fd, p, n) {
    const f = this.fds[fd];
    if (!f) return { err: E.BADF };
    if (!f.node || !f.node.dir) return { err: E.NOTDIR };
    return this.walk(f.node, this.str(p, n));
  }
  resize(node, size) {
    if (size > node.data.length) {
      const grown = new Uint8Array(Math.max(size, node.data.length * 2, 256));
      grown.set(node.data.subarray(0, node.size));
      node.data = grown;
    } else if (size < node.size) node.data.fill(0, size, node.size);
    node.size = size;
  }
  putStat(p, node, tty) {
    const v = this.view;
    this.bytes.fill(0, p, p + 64);
    v.setBigUint64(p + 8, BigInt(node ? node.ino : 0), true);
    v.setUint8(p + 16, this.type(node, tty));
    v.setBigUint64(p + 24, 1n, true);
    v.setBigUint64(p + 32, BigInt(node && node.data ? node.size : 0), true);
    for (const at of [40, 48, 56]) v.setBigUint64(p + at, node ? node.time : 0n, true);
  }
  type(node, tty) { return !node || tty ? 2 : node.dir ? 3 : 4; }
  iovs(p, n) {
    const v = this.view, r = [];
    for (let i = 0; i < n; i++) {
      const at = v.getUint32(p + 8 * i, true);
      r.push(this.bytes.subarray(at, at + v.getUint32(p + 8 * i + 4, true)));
    }
    return r;
  }
  doRead(fd, iov, n, off, out) {
    const f = this.fds[fd];
    if (!f || f.out) return E.BADF;
    if (f.node.dir) return E.ISDIR;
    let pos = off ?? f.pos, total = 0;
    for (const b of this.iovs(iov, n)) {
      const k = Math.max(0, Math.min(b.length, f.node.size - pos));
      b.set(f.node.data.subarray(pos, pos + k));
      pos += k; total += k;
      if (k < b.length) break;
    }
    if (off === null) f.pos = pos;
    this.view.setUint32(out, total, true);
    return E.OK;
  }
  doWrite(fd, iov, n, off, out) {
    const f = this.fds[fd];
    if (!f || f.tty) return E.BADF;
    let total = 0;
    if (f.out) {
      for (const b of this.iovs(iov, n)) if (b.length) this.write(f.out, b.slice()), total += b.length;
    } else {
      if (f.node.dir) return E.ISDIR;
      let pos = off ?? (f.append ? f.node.size : f.pos);
      for (const b of this.iovs(iov, n)) {
        if (pos + b.length > f.node.size) this.resize(f.node, pos + b.length);
        f.node.data.set(b, pos);
        pos += b.length; total += b.length;
      }
      f.node.time = BigInt(Date.now()) * 1000000n;
      if (off === null) f.pos = pos;
    }
    this.view.setUint32(out, total, true);
    return E.OK;
  }
  putList(list, ptrs, buf) {
    for (const s of list) { this.view.setUint32(ptrs, buf, true); this.bytes.set(s, buf); ptrs += 4; buf += s.length; }
    return E.OK;
  }
  putSizes(list, count, size) {
    this.view.setUint32(count, list.length, true);
    this.view.setUint32(size, list.reduce((a, s) => a + s.length, 0), true);
    return E.OK;
  }
  open(node, append) {
    let fd = 0;
    while (this.fds[fd]) fd++;
    this.fds[fd] = { node, pos: 0, append };
    return fd;
  }
  get imports() {
    const w = this, num = Number;
    const own = {
      args_sizes_get: (c, s) => w.putSizes(w.args, c, s),
      args_get: (p, b) => w.putList(w.args, p, b),
      environ_sizes_get: (c, s) => w.putSizes(w.env, c, s),
      environ_get: (p, b) => w.putList(w.env, p, b),
      clock_res_get: (id, p) => (w.view.setBigUint64(p, 1000000n, true), E.OK),
      clock_time_get(id, precision, p) {
        const ms = id === 0 ? Date.now() : performance.now();
        w.view.setBigUint64(p, BigInt(Math.round(ms * 1e6)), true);
        return E.OK;
      },
      random_get(p, n) {
        for (let i = 0; i < n; i += 65536) crypto.getRandomValues(w.bytes.subarray(p + i, p + Math.min(n, i + 65536)));
        return E.OK;
      },
      proc_exit(code) { throw new Exit(code); },
      sched_yield: () => E.OK,
      // Clocks only: a sleep waits here, on the worker's own thread.
      poll_oneoff(subs, events, n, out) {
        let wait = Infinity, first = 0;
        for (let i = 0; i < n; i++) {
          const s = subs + 48 * i, clock = w.view.getUint8(s + 8) === 0;
          let ms = 0;
          if (clock) {
            ms = num(w.view.getBigUint64(s + 24, true)) / 1e6;
            if (w.view.getUint16(s + 40, true) & 1) ms -= w.view.getUint32(s + 16, true) === 0 ? Date.now() : performance.now();
          }
          if (ms < wait) wait = ms, first = s;
        }
        pause(wait);
        w.bytes.fill(0, events, events + 32);
        w.view.setBigUint64(events, w.view.getBigUint64(first, true), true);
        w.view.setUint8(events + 10, w.view.getUint8(first + 8));
        w.view.setUint32(out, 1, true);
        return E.OK;
      },
      fd_prestat_get(fd, p) {
        if (fd !== 3) return E.BADF;
        w.view.setUint32(p, 0, true); w.view.setUint32(p + 4, 1, true);
        return E.OK;
      },
      fd_prestat_dir_name(fd, p) { if (fd !== 3) return E.BADF; w.bytes[p] = 47; return E.OK; },
      fd_fdstat_get(fd, p) {
        const f = w.fds[fd];
        if (!f) return E.BADF;
        w.bytes.fill(0, p, p + 24);
        w.view.setUint8(p, w.type(f.node, f.tty));
        w.view.setUint16(p + 2, f.append ? 1 : 0, true);
        const rights = f.out || f.tty ? 0x1fffffdbn : 0x3fffffffn;  // no seek or tell: a terminal
        w.view.setBigUint64(p + 8, rights, true); w.view.setBigUint64(p + 16, 0x3fffffffn, true);
        return E.OK;
      },
      fd_fdstat_set_flags(fd, flags) { if (!w.fds[fd]) return E.BADF; w.fds[fd].append = !!(flags & 1); return E.OK; },
      fd_filestat_get(fd, p) { const f = w.fds[fd]; if (!f) return E.BADF; w.putStat(p, f.node, f.tty); return E.OK; },
      fd_filestat_set_size(fd, n) { const f = w.fds[fd]; if (!f || !f.node || !f.node.data) return E.BADF; w.resize(f.node, num(n)); return E.OK; },
      fd_filestat_set_times: () => E.OK, path_filestat_set_times: () => E.OK,
      fd_advise: () => E.OK, fd_sync: () => E.OK, fd_datasync: () => E.OK,
      fd_allocate(fd, off, n) { const f = w.fds[fd]; if (!f || !f.node || !f.node.data) return E.BADF; const end = num(off + n); if (end > f.node.size) w.resize(f.node, end); return E.OK; },
      fd_close(fd) { if (!w.fds[fd]) return E.BADF; w.fds[fd] = undefined; return E.OK; },
      fd_renumber(from, to) { if (!w.fds[from]) return E.BADF; if (from !== to) w.fds[to] = w.fds[from], w.fds[from] = undefined; return E.OK; },
      fd_read: (fd, iov, n, out) => w.doRead(fd, iov, n, null, out),
      fd_pread: (fd, iov, n, off, out) => w.doRead(fd, iov, n, num(off), out),
      fd_write: (fd, iov, n, out) => w.doWrite(fd, iov, n, null, out),
      fd_pwrite: (fd, iov, n, off, out) => w.doWrite(fd, iov, n, num(off), out),
      fd_seek(fd, off, whence, out) {
        const f = w.fds[fd];
        if (!f) return E.BADF;
        if (f.out || f.tty) return E.SPIPE;
        const pos = num(off) + (whence === 1 ? f.pos : whence === 2 ? f.node.size : 0);
        if (pos < 0) return E.INVAL;
        f.pos = pos;
        w.view.setBigUint64(out, BigInt(pos), true);
        return E.OK;
      },
      fd_readdir(fd, buf, len, cookie, used) {
        const f = w.fds[fd];
        if (!f || !f.node || !f.node.dir) return E.NOTDIR;
        const list = [['.', f.node], ['..', f.node], ...f.node.dir], enc = new TextEncoder();
        let at = 0;
        for (let i = num(cookie); i < list.length && at < len; i++) {
          const name = enc.encode(list[i][0]), e = new Uint8Array(24 + name.length), v = new DataView(e.buffer);
          v.setBigUint64(0, BigInt(i + 1), true); v.setBigUint64(8, BigInt(list[i][1].ino), true);
          v.setUint32(16, name.length, true); v.setUint8(20, w.type(list[i][1])); e.set(name, 24);
          const k = Math.min(e.length, len - at);
          w.bytes.set(e.subarray(0, k), buf + at);
          at += k;
        }
        w.view.setUint32(used, at, true);
        return E.OK;
      },
      path_open(dfd, follow, p, n, oflags, rights, inheriting, fdflags, out) {
        let { err, parent, leaf, node } = w.at(dfd, p, n);
        if (err) return err;
        if (node && (oflags & 5) === 5) return E.EXIST;
        if (!node) {
          if (!(oflags & 1)) return E.NOENT;
          parent.dir.set(leaf, node = w.newFile());
        }
        if (oflags & 2 && !node.dir) return E.NOTDIR;
        if (node.dir && rights & 64n && !(oflags & 2)) return E.ISDIR;
        if (oflags & 8 && node.data) w.resize(node, 0);
        w.view.setUint32(out, w.open(node, !!(fdflags & 1)), true);
        return E.OK;
      },
      path_filestat_get(dfd, follow, p, n, out) {
        const { err, node } = w.at(dfd, p, n);
        if (err || !node) return err || E.NOENT;
        w.putStat(out, node);
        return E.OK;
      },
      path_create_directory(dfd, p, n) {
        const { err, parent, leaf, node } = w.at(dfd, p, n);
        if (err || node) return err || E.EXIST;
        parent.dir.set(leaf, w.newDir());
        return E.OK;
      },
      path_unlink_file(dfd, p, n) {
        const { err, parent, leaf, node } = w.at(dfd, p, n);
        if (err || !node) return err || E.NOENT;
        if (node.dir) return E.ISDIR;
        parent.dir.delete(leaf);
        return E.OK;
      },
      path_remove_directory(dfd, p, n) {
        const { err, parent, leaf, node } = w.at(dfd, p, n);
        if (err || !node) return err || E.NOENT;
        if (!node.dir) return E.NOTDIR;
        if (node.dir.size) return E.NOTEMPTY;
        parent.dir.delete(leaf);
        return E.OK;
      },
      path_rename(d1, p1, n1, d2, p2, n2) {
        const a = w.at(d1, p1, n1), b = w.at(d2, p2, n2);
        if (a.err || b.err || !a.node) return a.err || b.err || E.NOENT;
        if (a.node === b.node) return E.OK;
        if (b.node && b.node.dir) { if (!a.node.dir) return E.ISDIR; if (b.node.dir.size) return E.NOTEMPTY; }
        else if (b.node && a.node.dir) return E.NOTDIR;
        a.parent.dir.delete(a.leaf);
        b.parent.dir.set(b.leaf, a.node);
        return E.OK;
      },
      path_link(d1, follow, p1, n1, d2, p2, n2) {
        const a = w.at(d1, p1, n1), b = w.at(d2, p2, n2);
        if (a.err || b.err || !a.node || b.node) return a.err || b.err || (a.node ? E.EXIST : E.NOENT);
        b.parent.dir.set(b.leaf, a.node);
        return E.OK;
      },
      path_readlink: () => E.INVAL,
    };
    return new Proxy(own, { get: (o, k) => o[k] ?? (() => E.NOSYS), has: () => true });
  }
  async start(module) {
    const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: this.imports });
    this.memory = instance.exports.memory;
    try { instance.exports._start(); return 0; } catch (e) { if (e instanceof Exit) return e.code; throw e; }
  }
}
