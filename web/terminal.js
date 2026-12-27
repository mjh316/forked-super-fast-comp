// A small terminal: plain text goes to `line(text, classes)`; a program that moves the cursor or opens the alternate
// screen is drawn on a canvas. Half blocks are drawn as pixels, so a full-screen truecolor animation stays cheap.
class Terminal {
  constructor(canvas, cols, rows, line) {
    Object.assign(this, { canvas, cols, rows, line, decoders: { 1: new TextDecoder(), 2: new TextDecoder() }, rest: '' });
    this.screen = false;      // the program draws on the canvas
    this.alternate = false;   // the alternate screen is open: nothing goes to `line`
    this.held = false;        // inside a synchronized update
    this.cursor = true;
    this.frames = 0;
    this.pixels = new OffscreenCanvas(cols, rows * 2);
    this.image = new ImageData(cols, rows * 2);
    this.rgba = new Uint32Array(this.image.data.buffer);
    const n = cols * rows;
    this.chars = new Uint32Array(n); this.fore = new Uint32Array(n); this.back = new Uint32Array(n); this.bold = new Uint8Array(n);
    this.sgr([0]);
    this.clear(0, n);
    this.x = this.y = 0; this.saved = [0, 0];
  }
  static rgb(r, g, b) { return (0xff000000 | b << 16 | g << 8 | r) >>> 0; }
  static palette(i) {
    const base = [0x000000, 0xc33b3b, 0x4e9a3a, 0xb58a1b, 0x4f6fe0, 0xa050b8, 0x2f9c9c, 0xd0d0d0,
                  0x707070, 0xff7a7a, 0x8fdc78, 0xf2cf5b, 0x8fa6ff, 0xdf94f2, 0x74dede, 0xffffff];
    if (i < 16) return Terminal.rgb(base[i] >> 16, base[i] >> 8 & 255, base[i] & 255);
    if (i > 231) return Terminal.rgb(...Array(3).fill(8 + 10 * (i - 232)));
    const level = k => k ? 55 + 40 * k : 0, k = i - 16;
    return Terminal.rgb(level(k / 36 | 0), level((k / 6 | 0) % 6), level(k % 6));
  }
  clear(from, to) {
    this.chars.fill(32, from, to); this.bold.fill(0, from, to);
    this.fore.fill(this.fg, from, to); this.back.fill(this.bg, from, to);
  }
  sgr(p) {
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === 0) this.fg = Terminal.palette(7), this.bg = Terminal.palette(0), this.strong = 0, this.swap = false, this.style = [];
      else if (c === 1) this.strong = 1, this.style = [...this.style, 'b'];
      else if (c === 2) this.style = [...this.style, 'd'];
      else if (c === 22) this.strong = 0, this.style = this.style.filter(s => s !== 'b' && s !== 'd');
      else if (c === 7) this.swap = true;
      else if (c === 27) this.swap = false;
      else if (c === 38 || c === 48) {
        const color = p[i + 1] === 2 ? Terminal.rgb(p[i + 2] & 255, p[i + 3] & 255, p[i + 4] & 255) : Terminal.palette(p[i + 2] & 255);
        i += p[i + 1] === 2 ? 4 : 2;
        if (c === 38) this.fg = color; else this.bg = color;
      } else if (c === 39) this.fg = Terminal.palette(7), this.style = this.style.filter(s => s[0] !== 'c');
      else if (c === 49) this.bg = Terminal.palette(0);
      else if (c >= 30 && c < 38) this.fg = Terminal.palette(c - 30), this.style = [...this.style.filter(s => s[0] !== 'c'), 'c' + c];
      else if (c >= 90 && c < 98) this.fg = Terminal.palette(c - 82), this.style = [...this.style.filter(s => s[0] !== 'c'), 'c' + (c - 60)];
      else if (c >= 40 && c < 48) this.bg = Terminal.palette(c - 40);
      else if (c >= 100 && c < 108) this.bg = Terminal.palette(c - 92);
    }
  }
  newline() {
    if (this.y < this.rows - 1) { this.y++; return; }
    for (const a of [this.chars, this.fore, this.back, this.bold]) a.copyWithin(0, this.cols);
    this.clear(this.cols * (this.rows - 1), this.cols * this.rows);
  }
  put(code) {
    if (code === 10) { this.x = 0; return this.newline(); }
    if (code === 13) { this.x = 0; return; }
    if (code === 8) { this.x = Math.max(0, this.x - 1); return; }
    if (code === 9) { this.x = Math.min(this.cols - 1, (this.x | 7) + 1); return; }
    if (code < 32) return;
    if (this.x >= this.cols) this.x = 0, this.newline();
    const at = this.y * this.cols + this.x++;
    this.chars[at] = code; this.bold[at] = this.strong;
    this.fore[at] = this.swap ? this.bg : this.fg; this.back[at] = this.swap ? this.fg : this.bg;
  }
  control(mark, p, final) {
    const n = Math.max(1, p[0]), { cols, rows } = this, at = this.y * cols + Math.min(this.x, cols - 1);
    if (final === 'm') return this.sgr(p);
    if (mark === '?') {
      const on = final === 'h';
      if (!on && final !== 'l') return;
      for (const mode of p) {
        if (mode === 25) this.cursor = on;
        else if (mode === 2026) { if (this.held && !on) this.frames++; this.held = on; }
        else if (mode === 1049 || mode === 47 || mode === 1047) {
          this.alternate = this.screen = on;
          if (on) this.saved = [this.x, this.y]; else [this.x, this.y] = this.saved;
          this.clear(0, cols * rows);
        }
      }
      return;
    }
    if (mark || !'HfABCDEFGdJKXsu'.includes(final)) return;
    this.screen = true;
    const move = (x, y) => { this.x = Math.max(0, Math.min(cols - 1, x)); this.y = Math.max(0, Math.min(rows - 1, y)); };
    switch (final) {
      case 'H': case 'f': move((p[1] || 1) - 1, n - 1); break;
      case 'A': move(this.x, this.y - n); break;
      case 'B': move(this.x, this.y + n); break;
      case 'C': move(this.x + n, this.y); break;
      case 'D': move(this.x - n, this.y); break;
      case 'E': move(0, this.y + n); break;
      case 'F': move(0, this.y - n); break;
      case 'G': move(n - 1, this.y); break;
      case 'd': move(this.x, n - 1); break;
      case 'J': this.clear(p[0] ? 0 : at, p[0] === 1 ? at + 1 : cols * rows); break;
      case 'K': this.clear(p[0] ? this.y * cols : at, p[0] === 1 ? at + 1 : (this.y + 1) * cols); break;
      case 'X': this.clear(at, Math.min(at + n, (this.y + 1) * cols)); break;
      case 's': this.saved = [this.x, this.y]; break;
      case 'u': [this.x, this.y] = this.saved; break;
    }
  }
  write(fd, bytes) {
    this.dirty = true;
    if (this.alternate && this.clean) bytes = bytes.subarray(this.fast(bytes));
    if (!bytes.length) return;
    this.slow(fd, bytes);
    this.clean = !this.rest && bytes.at(-1) < 128;   // no character or sequence is open
  }
  // Full-screen programs send megabytes a second: characters, colors and cursor moves are read straight from the
  // bytes. Returns where it met anything else, which `slow` then takes.
  fast(b) {
    const { chars, fore, back, bold, cols } = this, n = b.length, p = [];
    let i = 0;
    while (i < n) {
      let c = b[i];
      if (c === 27) {
        if (b[i + 1] !== 91) return i;
        const mark = b[i + 2] === 63 ? '?' : '';
        let k = i + 2 + mark.length, count = 0, value = 0;
        for (;; k++) {
          if (k >= n) return i;
          c = b[k];
          if (c >= 48 && c < 58) value = value * 10 + c - 48;
          else { p[count++] = value; value = 0; if (c !== 59) break; }
        }
        const color = c === 109 && count === 5 && p[1] === 2 && !mark;
        if (color && p[0] === 38) this.fg = (0xff000000 | p[4] << 16 | p[3] << 8 | p[2]) >>> 0;
        else if (color && p[0] === 48) this.bg = (0xff000000 | p[4] << 16 | p[3] << 8 | p[2]) >>> 0;
        else if (c >= 64 && c < 127) this.control(mark, p.slice(0, count), String.fromCharCode(c));
        else return i;
        i = k + 1;
        if (!this.alternate) return i;   // back to plain text
        continue;
      }
      let size = 1;
      if (c >= 128) {
        size = c < 224 ? 2 : c < 240 ? 3 : 4;
        if (c < 194 || c > 244 || i + size > n) return i;
        c &= 127 >> size;
        for (let k = 1; k < size; k++) c = c << 6 | b[i + k] & 63;
      }
      if (c < 32 || this.x >= cols || this.swap) this.put(c);
      else {
        const at = this.y * cols + this.x++;
        chars[at] = c; fore[at] = this.fg; back[at] = this.bg; bold[at] = this.strong;
      }
      i += size;
    }
    return n;
  }
  slow(fd, bytes) {
    const text = this.rest + this.decoders[fd].decode(bytes, { stream: true });
    // CSI, OSC and two-byte sequences.
    const escape = /\x1b(?:\[([<=>?]?)([\d;:]*)[ -\/]*([@-~])|\][^\x07\x1b]*(?:\x07|\x1b\\)|[^[\]])/g;
    let from = 0;
    const plain = to => {
      if (from === to) return;
      const s = text.slice(from, to);
      if (!this.alternate) this.line(s, this.style.join(' '));
      for (const c of s) this.put(c.codePointAt(0));
    };
    for (let m; (m = escape.exec(text));) {
      plain(m.index);
      from = escape.lastIndex;
      if (m[3]) this.control(m[1], m[2].split(/[;:]/).map(Number), m[3]);
    }
    // An unfinished sequence waits for the next write.
    const open = text.indexOf('\x1b', from), cut = open >= 0 && text.length - open < 4096;
    plain(cut ? open : text.length);
    this.rest = cut ? text.slice(open) : '';
  }
  draw() {
    if (!this.dirty || this.held || !this.screen) return;
    this.dirty = false;
    const { cols, rows, canvas, chars, fore, back, rgba } = this;
    const cell = Math.max(4, Math.round(canvas.clientWidth * devicePixelRatio / cols)), high = 2 * cell;
    if (canvas.width !== cell * cols || canvas.height !== high * rows) canvas.width = cell * cols, canvas.height = high * rows;
    const letters = [];
    for (let i = 0, y = 0; y < rows; y++)
      for (let x = 0, top = 2 * y * cols; x < cols; x++, i++, top++) {
        const c = chars[i];
        rgba[top] = c === 0x2580 || c === 0x2588 ? fore[i] : back[i];
        rgba[top + cols] = c === 0x2584 || c === 0x2588 ? fore[i] : back[i];
        if (c > 32 && c !== 0x2580 && c !== 0x2584 && c !== 0x2588) letters.push(i);
      }
    this.pixels.getContext('2d').putImageData(this.image, 0, 0);
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(this.pixels, 0, 0, canvas.width, canvas.height);
    const css = c => `rgb(${c & 255} ${c >> 8 & 255} ${c >> 16 & 255})`;
    g.textBaseline = 'middle'; g.textAlign = 'center';
    for (const i of letters) {
      g.font = `${this.bold[i] ? 'bold ' : ''}${Math.round(cell * 1.6)}px "JetBrains Mono", ui-monospace, monospace`;
      g.fillStyle = css(fore[i]);
      g.fillText(String.fromCodePoint(chars[i]), (i % cols + .5) * cell, ((i / cols | 0) + .53) * high);
    }
    if (this.cursor) {
      g.fillStyle = css(Terminal.palette(7)); g.globalAlpha = .6;
      g.fillRect(Math.min(this.x, cols - 1) * cell, this.y * high, cell, high);
      g.globalAlpha = 1;
    }
  }
}
