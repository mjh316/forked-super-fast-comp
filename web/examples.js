const examples = [
  { id: 'blackhole', name: 'Black hole (terminal)', lang: 'cpp', terminal: '240x75', options: '-std=c++17 -O3 -ffast-math -pthread', code: String.raw`// blackhole.cpp - a real-time ray-traced black hole in your terminal.
//
//   g++ -std=c++17 -O3 -ffast-math -pthread blackhole.cpp -o blackhole && ./blackhole
//
// Needs a truecolor terminal. Ctrl+C quits. Smaller font = higher resolution.
// Optional: ./blackhole 100   renders 100 frames, then exits.
//
// Every pixel is a photon traced backwards from the camera through curved
// space. Units: Schwarzschild radius = 1. A photon stays in one plane through
// the hole, and with u = 1/r its path there obeys the exact orbit equation
//     u'' = 3/2 * u^2 - u
// The hole is round, so photons that leave the camera at the same angle from its
// center bend the same way. Each frame traces one photon per angle, finely, and
// every pixel then looks up where its own path meets the disk, or the sky.

#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <csignal>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <thread>
#include <vector>
#include <sys/ioctl.h>
#include <unistd.h>

struct V {
    float x = 0, y = 0, z = 0;
    V operator+(V o) const { return {x + o.x, y + o.y, z + o.z}; }
    V operator-(V o) const { return {x - o.x, y - o.y, z - o.z}; }
    V operator*(float s) const { return {x * s, y * s, z * s}; }
};
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
static V norm(V a) { return a * (1.f / std::sqrt(dot(a, a))); }

static float hash(int x, int y, int z = 0) {
    uint32_t h = uint32_t(x) * 374761393u + uint32_t(y) * 668265263u + uint32_t(z) * 2147483647u;
    h = (h ^ (h >> 13)) * 1274126177u;
    return float((h ^ (h >> 16)) & 0xffffff) / float(0x1000000);
}

// Value noise that wraps in x, so the disk has no seam.
static float noise(float x, float y, int wrap) {
    float fx = std::floor(x), fy = std::floor(y);
    int ix = int(fx), iy = int(fy);
    float u = x - fx, v = y - fy;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    auto w = [&](int i) { return ((i % wrap) + wrap) % wrap; };
    float a = hash(w(ix), iy), b = hash(w(ix + 1), iy);
    float c = hash(w(ix), iy + 1), d = hash(w(ix + 1), iy + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

constexpr float PI = 3.14159265f;
constexpr float R_IN = 3.0f;    // innermost stable circular orbit
constexpr float R_OUT = 10.5f;

// Quick stand-ins for the slow math functions, right to about 0.001.
template <int N> struct Curve {        // a function of x in [from, to], as a table
    std::array<float, N + 2> y;
    float from, scale;
    template <class F> Curve(float from, float to, F f) : from(from), scale(N / (to - from)) {
        for (int i = 0; i < N + 2; i++) y[i] = f(from + i / scale);
    }
    float operator()(float x) const {
        x = std::clamp((x - from) * scale, 0.f, float(N));
        int i = int(x);
        return y[i] + (y[i + 1] - y[i]) * (x - i);
    }
};
static float arctan2(float y, float x) {
    float ax = std::fabs(x), ay = std::fabs(y), a = std::min(ax, ay) / (std::max(ax, ay) + 1e-20f), s = a * a;
    float r = a * (0.99997726f + s * (-0.33262347f + s * (0.19354346f + s * (-0.11643287f + s * (0.05265332f - s * 0.01172120f)))));
    if (ay > ax) r = PI / 2 - r;
    if (x < 0) r = PI - r;
    return y < 0 ? -r : r;
}
static float cosine(float x) {
    x = x / (2 * PI);
    x = 1 - 4 * std::fabs(x - std::floor(x + 0.5f));             // 1 at 0, -1 at half a turn
    float s = x * x;
    return x * (1.57079f + s * (-0.645921f + s * (0.0794877f - s * 0.0043578f)));
}
static const Curve<1024> kepler(R_IN, R_OUT, [](float r) { return 2.6f * std::pow(r, -1.5f); });
static const Curve<1024> warmth(R_IN, R_OUT, [](float r) { return std::pow(R_IN / r, 0.75f); });
static const Curve<1024> power(R_IN, R_OUT, [](float r) { return 2.3f * std::pow(R_IN / r, 1.6f); });
static const Curve<1024> bell(0, 8, [](float x) { return std::exp(-x); });

static float swirl(float r, float phi, float turned) {
    float a = (phi - turned) / (2 * PI);                          // Kepler rotation
    return 0.6f * noise(a * 10, r * 2.6f, 10) + 0.4f * noise(a * 26, r * 6.5f, 26);
}

// Light emitted by the disk at p, for a photon travelling along dir (backwards).
static V disk(V p, V dir, float r, float t, float& alpha) {
    float phi = arctan2(p.z, p.x);
    // Inner gas laps outer gas and would wind up forever, so crossfade two
    // copies of the pattern that periodically restart.
    constexpr float T = 24;
    float c1 = t - T * std::floor(t / T), c2 = c1 < T / 2 ? c1 + T / 2 : c1 - T / 2;
    float w = 1 - std::fabs(2 * c1 / T - 1), k = kepler(r);
    float n = swirl(r, phi, c1 * k) * w + swirl(r, phi + 2, c2 * k) * (1 - w);
    n = std::clamp((n - 0.22f) * 1.8f, 0.f, 1.3f);

    float edge = std::clamp((r - R_IN) * 2.5f, 0.f, 1.f) * std::clamp((R_OUT - r) / 4.f, 0.f, 1.f);
    alpha = std::clamp(edge * (0.35f + n), 0.f, 0.96f);

    // Doppler beaming and gravitational redshift.
    float v = std::sqrt(0.5f / (r - 1));
    V vel = V{-p.z / r, 0, p.x / r} * v;
    float g = std::sqrt(1 - 1.5f / r) / (1 + dot(vel, norm(dir)));
    float heat = warmth(r) * g;
    float I = power(r) * g * g * g * (0.25f + n);
    return V{1.0f, 0.30f + 0.42f * heat, 0.06f + 0.50f * heat * heat} * I;
}

static V sky(V d) {
    V c{0.004f, 0.005f, 0.012f};
    float across = d.y * 0.8f + d.x * 0.45f, band = bell(14 * across * across);
    c = c + V{0.030f, 0.022f, 0.045f} * band;
    constexpr float S = 42;
    int x = int(std::floor(d.x * S)), y = int(std::floor(d.y * S)), z = int(std::floor(d.z * S));
    float h = hash(x, y, z);
    if (h > 0.985f - 0.02f * band) {
        V o = d * S - V{x + .5f, y + .5f, z + .5f};
        float b = bell(9 * dot(o, o)) * (0.3f + 1.6f * hash(y, z, x));
        float k = hash(z, x, y);
        c = c + V{0.75f + 0.25f * k, 0.85f, 1.0f - 0.3f * k} * b;
    }
    return c;
}

// The paths of photons that leave the camera, by the tangent of their angle from
// the hole's center. A path is u = 1/r at evenly spaced angles around the hole.
struct Paths {
    static constexpr int ANGLES = 1024, STEPS = 400;
    static constexpr float STEP = 3.6f * PI / STEPS;
    struct Path {
        int steps = 0;        // u is known up to here
        bool escapes = false;
        float exit = 0;       // the direction it leaves in
    };
    std::array<Path, ANGLES + 1> path;
    std::vector<float> u = std::vector<float>(size_t(ANGLES + 1) * (STEPS + 1));
    float widest = 1;

    const float* row(int i) const { return &u[size_t(i) * (STEPS + 1)]; }

    void trace(float dist, float widest_) {
        widest = widest_;
        for (int i = 0; i <= ANGLES; i++) {
            Path& p = path[i];
            float* out = &u[size_t(i) * (STEPS + 1)];
            float x = 1 / dist, dx = x / (widest * std::max(i, 1) / ANGLES);
            p = {};
            out[0] = x;
            for (int k = 1; k <= STEPS; k++) {
                auto f = [](float u) { return u * (1.5f * u - 1); };
                constexpr float h = STEP;                         // one step of Runge-Kutta
                float a1 = f(x), a2 = f(x + dx * (h / 2)), a3 = f(x + dx * (h / 2) + a1 * (h * h / 4)),
                      a4 = f(x + dx * h + a2 * (h * h / 2));
                float nx = x + h * dx + (a1 + a2 + a3) * (h * h / 6), ndx = dx + (a1 + 2 * a2 + 2 * a3 + a4) * (h / 6);
                out[k] = std::min(nx, 1.f), p.steps = k;
                if (nx > 1 / 1.01f) break;                        // swallowed by the horizon
                if (nx < 1 / 32.f && ndx < 0) {                   // far away and leaving
                    float part = (x - 1 / 32.f) / (x - nx);
                    p.escapes = true;
                    p.exit = (k - 1 + part) * h + std::atan2(1 / 32.f, -(dx + (ndx - dx) * part));
                    break;
                }
                x = nx, dx = ndx;
            }
        }
    }
};
static Paths paths;

// The light along the path that leaves the camera at out from the hole's center
// (a unit vector) in the direction side (another, across it), at an angle of tangent slope.
static V trace(V out, V side, float slope, float t) {
    float at = std::min(slope / paths.widest * Paths::ANGLES, Paths::ANGLES - 0.001f);
    int i = int(at), near = i + (at - i > 0.5f);
    const Paths::Path &p = paths.path[near], &a = paths.path[i], &b = paths.path[i + 1];
    const float *ua = paths.row(i), *ub = paths.row(i + 1);

    V col;
    float T = 1;                       // light still getting through
    // The path's plane cuts the disk's along a line through the hole: one crossing every half turn.
    float c = side.y, s = -out.y;
    if (s < 0) c = -c, s = -s;
    float first = arctan2(s, c), len = 1 / std::sqrt(c * c + s * s + 1e-20f);
    c *= len, s *= len;
    for (float phi = first;; phi += PI, c = -c, s = -s) {
        float k = phi / Paths::STEP;
        int j = int(k);
        if (j >= p.steps) break;
        float f = k - j, u, du;
        if (j < a.steps && j < b.steps) {
            float x = ua[j] + (ub[j] - ua[j]) * (at - i), y = ua[j + 1] + (ub[j + 1] - ua[j + 1]) * (at - i);
            u = x + (y - x) * f, du = y - x;
        } else {
            const float* x = paths.row(near);
            u = x[j] + (x[j + 1] - x[j]) * f, du = x[j + 1] - x[j];
        }
        if (u < 1 / R_IN && u > 1 / R_OUT) {
            float r = 1 / u, alpha;
            V radial = out * c + side * s, around = side * c - out * s;
            V e = disk(radial * r, radial * (-du / Paths::STEP) + around * u, r, t, alpha);
            col = col + e * (T * alpha);
            T *= 1 - alpha;
            if (T < 0.02f) return col;
        }
    }
    if (!p.escapes) return col;
    float exit = a.escapes && b.escapes ? a.exit + (b.exit - a.exit) * (at - i) : p.exit;
    return col + sky(out * cosine(exit) + side * cosine(exit - PI / 2)) * T;
}

static const Curve<4096> film(0, 6, [](float x) { return 1 - std::exp(-1.5f * x); });
// Steep near black, so by the square root.
static const Curve<4096> brightness(0, 1, [](float x) { return 255 * std::pow(x * x, 1 / 2.2f); });

static volatile std::sig_atomic_t running = 1;
static void stop(int) { running = 0; }

static void put(const std::string& s) {
    for (size_t i = 0; i < s.size();) {
        ssize_t n = write(1, s.data() + i, s.size() - i);
        if (n > 0) i += size_t(n);
        else if (!running || n == 0) return;
    }
}

int main(int argc, char** argv) {
    long maxFrames = argc > 1 ? std::atol(argv[1]) : 0;
    std::signal(SIGINT, stop);
    std::signal(SIGTERM, stop);
    std::signal(SIGPIPE, stop);
    put("\x1b[?1049h\x1b[?25l\x1b[2J");  // alternate screen, hide cursor

    using clk = std::chrono::steady_clock;
    auto start = clk::now();
    unsigned nt = std::max(1u, std::thread::hardware_concurrency());
    int pc = 0, pr = 0;

    for (long f = 0; running && (!maxFrames || f < maxFrames); f++) {
        auto t0 = clk::now();
        float t = std::chrono::duration<float>(t0 - start).count();

        winsize ws{};
        ioctl(1, TIOCGWINSZ, &ws);
        int C = ws.ws_col ? ws.ws_col : 120, R = ws.ws_row ? ws.ws_row : 40;
        int W = C, H = R * 2;          // each cell holds two stacked pixels

        float az = t * 0.07f, el = 0.17f + 0.11f * std::sin(t * 0.13f);
        float dist = 20 + 2 * std::sin(t * 0.09f);
        V cam = V{std::cos(az) * std::cos(el), std::sin(el), std::sin(az) * std::cos(el)} * dist;
        V fwd = norm(cam * -1.f);
        V right = norm(cross(fwd, V{0.12f, 1, 0}));
        V up = cross(right, fwd);
        float scale = std::max(1.0f / H, 1.45f / W);

        paths.trace(dist, scale * std::hypot(W / 2.f, H / 2.f));
        V away = fwd * -1.f;

        std::vector<V> img(size_t(W) * H);
        std::atomic<int> next{0};
        auto work = [&] {
            for (int y; (y = next++) < H;)
                for (int x = 0; x < W; x++) {
                    V c;
                    for (int s = 0; s < 2; s++) {   // 2x antialiasing
                        float u = (x + 0.25f + 0.5f * s - W / 2.f) * scale;
                        float w = (H / 2.f - y - 0.25f - 0.5f * s) * scale;
                        float slope = std::sqrt(u * u + w * w) + 1e-9f;
                        V q = trace(away, (right * u + up * w) * (1 / slope), slope, t);
                        // Tone-map per sample so bright edges stay smooth.
                        c = c + V{film(q.x), film(q.y), film(q.z)} * 0.5f;
                    }
                    img[size_t(y) * W + x] = c;
                }
        };
        std::vector<std::thread> pool;
        for (unsigned i = 1; i < nt; i++) pool.emplace_back(work);
        work();
        for (auto& th : pool) th.join();

        // Upper half block: foreground = top pixel, background = bottom pixel.
        std::string out;
        out.reserve(size_t(W) * R * 42);
        out = "\x1b[?2026h";                        // synchronized update
        if (C != pc || R != pr) out += "\x1b[2J";
        pc = C; pr = R;
        auto rgb = [](V c) {
            auto b = [](float v) { return int(brightness(std::sqrt(v))); };
            return b(c.x) << 16 | b(c.y) << 8 | b(c.z);
        };
        auto number = [&](int n) {
            if (n > 99) out += char('0' + n / 100);
            if (n > 9) out += char('0' + n / 10 % 10);
            out += char('0' + n % 10);
        };
        auto color = [&](int kind, int c) {
            out += kind == 38 ? "\x1b[38;2;" : "\x1b[48;2;";
            number(c >> 16), out += ';', number(c >> 8 & 255), out += ';', number(c & 255), out += 'm';
        };
        for (int y = 0; y < R; y++) {
            out += "\x1b[" + std::to_string(y + 1) + ";1H";
            int fg = -1, bg = -1;
            for (int x = 0; x < W; x++) {
                int a = rgb(img[size_t(2 * y) * W + x]), b = rgb(img[size_t(2 * y + 1) * W + x]);
                if (a != fg) color(38, fg = a);
                if (b != bg) color(48, bg = b);
                out += "\u2580";
            }
        }
        out += "\x1b[0m\x1b[?2026l";
        put(out);
        std::this_thread::sleep_until(t0 + std::chrono::microseconds(16667));
    }
    put("\x1b[0m\x1b[?25h\x1b[?1049l");             // restore the terminal
}
` },
  { id: 'jellyfish', name: 'Jellyfish (terminal)', lang: 'cpp', terminal: '240x75', options: '-std=c++23 -O3 -ffast-math', code: String.raw`// jellyfish.cpp - a bloom of glowing deep-sea jellyfish in your terminal.
//
//   forked-super-fast-comp -std=c++23 -O3 -ffast-math jellyfish.cpp -o jellyfish && ./jellyfish
//
// Needs a truecolor terminal. Ctrl+C quits. Smaller font = higher resolution.
// Optional: ./jellyfish 100   renders 100 frames, then exits.
//
// Nothing here is a picture. Each bell is a thin glowing shell that contracts and
// relaxes; it looks brighter at its edge because the eye passes through more of it
// there. Tentacles and arms are ropes dragged through moving water. Every beat sends
// a wave of light from the crown down to the tips, and it lights the drifting plankton.

#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <csignal>
#include <cstdlib>
#include <string>
#include <thread>
#include <vector>
#include <sys/ioctl.h>
#include <unistd.h>

struct V {
    float x = 0, y = 0, z = 0;
    V operator+(V o) const { return {x + o.x, y + o.y, z + o.z}; }
    V operator-(V o) const { return {x - o.x, y - o.y, z - o.z}; }
    V operator*(float s) const { return {x * s, y * s, z * s}; }
    V& operator+=(V o) { return *this = *this + o; }
};
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V norm(V a) { return a * (1 / std::sqrt(dot(a, a) + 1e-12f)); }
static V mix(V a, V b, float t) { return a * (1 - t) + b * t; }
static float fract(float x) { return x - std::floor(x); }
static float bump(float x) { return std::exp(-x * x); }

constexpr float TAU = 6.2831853f;

// A quick sine, right to about 0.001: water is made of a great many of them.
static float sine(float x) {
    x *= 1 / TAU, x -= std::floor(x + 0.5f);
    float y = x * (8 - 16 * std::fabs(x));
    return y * (0.775f + 0.225f * std::fabs(y));
}

static float rnd() {
    static unsigned s = 20261226;
    s ^= s << 13, s ^= s >> 17, s ^= s << 5;
    return float(s >> 8) / float(1 << 24);
}

// Four floats that the processor handles at once; the last one is unused.
typedef float Quad __attribute__((vector_size(16)));
static Quad quad(V v) { return Quad{v.x, v.y, v.z, 0}; }
static V vec(Quad q) { return {q[0], q[1], q[2]}; }

// ---- the picture: light adds up in a buffer with twice the resolution of the screen ----

static int W, H;          // of the buffer
static float zoom;        // buffer pixels per unit at distance 1
static std::vector<Quad> light;
static V eye, ex, ey, ez; // the camera and its axes

static V view(V p) { p = p - eye; return {dot(p, ex), dot(p, ey), dot(p, ez)}; }

static void splat(float x, float y, V c) {
    int i = int(std::floor(x)), j = int(std::floor(y));
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return;
    float u = x - i, v = y - j;
    Quad* p = &light[size_t(j) * W + i];
    Quad q = quad(c), low = q * v, high = q - low, a = high * u, b = low * u;
    p[0] += high - a, p[1] += a, p[W] += low - b, p[W + 1] += b;
}
// Water swallows red first, and everything in the end.
static V through_water(V c, float z) {
    return {c.x * std::exp(-0.21f * z), c.y * std::exp(-0.135f * z), c.z * std::exp(-0.105f * z)};
}
// Colors here have already been through the water. area is in world units: a patch of glowing skin.
static void glow(V p, V color, float area) {
    V q = view(p);
    if (q.z < 0.4f) return;
    float s = zoom / q.z;
    splat(W * 0.5f + q.x * s, H * 0.5f - q.y * s, color * (area * s * s));
}
static void line(V a, V b, V ca, V cb, float width) {
    V p = view(a), q = view(b);
    if (p.z < 0.4f || q.z < 0.4f) return;
    float s = zoom / p.z, t = zoom / q.z;
    float x0 = W * 0.5f + p.x * s, y0 = H * 0.5f - p.y * s, dx = W * 0.5f + q.x * t - x0, dy = H * 0.5f - q.y * t - y0;
    float len = std::sqrt(dx * dx + dy * dy);
    int n = std::min(400, int(len) + 1);
    V c0 = ca * (width * s * len / n), c1 = cb * (width * t * len / n);
    for (int i = 0; i < n; i++) {
        float u = (i + 0.5f) / n;
        splat(x0 + dx * u, y0 + dy * u, mix(c0, c1, u));
    }
}

// ---- the water ----

static V current(V p, float t) {
    return V{sine(p.y * 0.9f + t * 0.37f) + 0.6f * sine(p.z * 1.3f - t * 0.29f),
             0.5f * sine(p.x * 1.1f + t * 0.31f),
             sine(p.y * 0.8f - t * 0.33f + 2) + 0.6f * sine(p.x * 1.2f + t * 0.41f)} * 0.16f
           + V{0, -0.55f, 0};   // the bloom rises, and we rise with it
}

// ---- jellyfish ----

template <int N> struct Rope {
    std::array<V, N> p{}, v{};
    void start(V root, float seg) { for (int i = 0; i < N; i++) p[i] = root - V{0, seg * i, 0}; }
    void step(V root, V dir, float seg, float t, float dt) {
        p[0] = root;
        for (int i = 1; i < N; i++) {
            V old = p[i];
            v[i] += (current(old, t) - v[i]) * std::min(1.f, 5 * dt);   // drag
            V q = old + v[i] * dt;
            if (i < 4) q += (p[i - 1] + dir * seg - q) * (0.35f / i);  // stiff near the root
            q = p[i - 1] + norm(q - p[i - 1]) * seg;                   // does not stretch
            v[i] = (q - old) * (1 / dt);
            p[i] = q;
        }
    }
};

// What varies around the bell, looked up instead of computed for every patch.
struct Around { float cos, sin, scallop, canal, freckle, sway; };
constexpr int STEPS = 2048;
static std::array<Around, STEPS> around;
static void make_tables() {
    for (int i = 0; i < STEPS; i++) {
        float phi = (i + 0.5f) * TAU / STEPS;
        around[i] = {std::cos(phi), std::sin(phi), std::cos(16 * phi), std::pow(std::fabs(std::cos(8 * phi)), 24.f),
                     bump((fract(phi * 16 / TAU + 0.5f) - 0.5f) * 5), std::sin(3 * phi)};
    }
}

constexpr int TENTACLES = 26, ARMS = 5;

struct Jelly {
    V home, skin, core;
    float R, period, offset;
    V pos, axis{0, 1, 0}, side, front;
    float beat = 0;           // 0..1 within one contraction
    std::array<Rope<22>, TENTACLES> tentacle;
    std::array<Rope<15>, ARMS> arm;

    // Fast squeeze, slow recovery.
    static float squeeze(float b) {
        b = fract(b);
        float s = b < 0.26f ? b / 0.26f : 1 - (b - 0.26f) / 0.74f;
        return s * s * (3 - 2 * s);
    }
    // The wave of light: at is 0 at the crown, 1 at the rim, about 3 at the tips.
    float wave(float at) const {
        float s = beat * 4.2f - 0.3f;
        return bump((at - s) * 2.6f) + 0.7f * bump((at - s - 4.2f) * 2.6f);
    }
    V local(float r, float y, float phi) const {
        return pos + side * (r * std::cos(phi)) + front * (r * std::sin(phi)) + axis * y;
    }
    // A ring of the bell, u from crown (0) to rim (1), and a point on it.
    struct Ring { float r, y, scallop, sway; };
    Ring ring(float u) const {
        float c = squeeze(beat - 0.13f * u), a = u * 1.80f;
        float r = R * std::sin(a) * (1 + 0.12f * (1 - c) * u - 0.40f * c * u * u);
        return {r, R * (0.66f + 0.30f * c) * std::cos(a), 0.045f * u * u * u * u * r, R * 0.05f * u * u};
    }
    V on(const Ring& g, const Around& a) const {
        float r = g.r + g.scallop * a.scallop;
        return pos + side * (r * a.cos) + front * (r * a.sin) + axis * (g.y + g.sway * a.sway);
    }
    void move(float t) {
        beat = fract(t / period + offset);
        float k = offset * TAU;
        float surge = 0.16f * R * std::sin(TAU * (beat - 0.30f));
        pos = home + V{0.45f * std::sin(t * 0.13f + k), 0.50f * std::sin(t * 0.11f + 2 * k), 0.45f * std::cos(t * 0.12f + k)};
        axis = norm(V{0.42f * std::sin(t * 0.17f + 3 * k), 1, 0.42f * std::cos(t * 0.14f + 2 * k)});
        pos += axis * surge;
        side = norm(cross(axis, V{0.3f, 0, 1}));
        front = cross(side, axis);
    }
    V tentacle_root(int i) const { return on(ring(0.985f), around[(2 * i + 1) * STEPS / (2 * TENTACLES)]); }
    V arm_root(int i) const { return local(0.13f * R, 0.10f * R, i * TAU / ARMS); }
    float tentacle_seg(int i) const { return R * (0.145f + 0.05f * fract(i * 0.618f)); }
    void start(float t) {
        move(t);
        for (int i = 0; i < TENTACLES; i++) tentacle[i].start(tentacle_root(i), tentacle_seg(i));
        for (int i = 0; i < ARMS; i++) arm[i].start(arm_root(i), 0.17f * R);
    }
    void step(float t, float dt) {
        move(t);
        for (int i = 0; i < TENTACLES; i++) {
            V root = tentacle_root(i);
            tentacle[i].step(root, norm(axis * -1.f + norm(root - pos) * 0.35f), tentacle_seg(i), t, dt);
        }
        for (int i = 0; i < ARMS; i++) arm[i].step(arm_root(i), axis * -1.f, 0.17f * R, t, dt);
    }
    void draw(float t) const {
        float z = view(pos).z;
        if (z < 0.4f) return;
        float px = R * zoom / z;      // the bell's radius in pixels
        const V skin = through_water(this->skin, z), core = through_water(this->core, z);

        // The bell: rings of equal patches.
        int rings = std::clamp(int(px * 1.5f), 10, 260);
        for (int i = 0; i < rings; i++) {
            float u = (i + 0.5f) / rings, r = std::max(0.02f, std::sin(u * 1.8f));
            int n = std::clamp(int(r * px * 5.2f), 8, 1100);
            float area = (TAU * r * R / n) * (1.55f * R / rings);
            float rim = std::pow(u, 14.f), w = wave(u), dots = 0.35f * bump((u - 0.72f) * 14);
            V base = skin * (0.085f + 0.60f * rim + 0.38f * w) + core * (0.35f * rim * w);
            V canal = skin * (0.30f * u * (1 - rim)), freckle = core * dots;
            Ring g = ring(u);
            float turn = fract(i * 0.618f);
            for (int k = 0; k < n; k++) {
                const Around& a = around[int((k + turn) * STEPS / n) % STEPS];
                glow(on(g, a), base + canal * a.canal + freckle * a.freckle, area);
            }
        }
        // Four glowing horseshoes inside.
        for (int k = 0; k < 4; k++) {
            float mid = (k + 0.5f) * TAU / 4;
            V last;
            for (int i = 0; i <= 18; i++) {
                float a = mid + TAU * (0.12f + 0.76f * i / 18), r = 0.17f * R;
                float x = 0.33f * R * std::cos(mid) + r * std::cos(a), y = 0.33f * R * std::sin(mid) + r * std::sin(a);
                float shrink = 1 - 0.28f * squeeze(beat);
                V p = pos + (side * x + front * y) * shrink + axis * (0.40f * R);
                V c = core * (0.9f + 1.5f * wave(0.35f));
                if (i) line(last, p, c, c, 0.085f * R);
                last = p;
            }
        }
        // Frilled arms: ribbons that ripple.
        constexpr int N = 15;
        const int SUB = px > 40 ? 7 : px > 22 ? 5 : 4;
        struct Slice { float width; V color; };
        std::array<Slice, (N - 1) * 7> slice;
        for (int i = 0; i < (N - 1) * SUB; i++) {
            float s = float(i) / ((N - 1) * SUB);
            slice[i] = {R * 0.21f * std::pow(1 - s, 0.8f) * std::min(1.f, 0.35f + 5 * s),
                        mix(core, skin, 0.35f + 0.5f * s) * ((0.13f + 0.75f * wave(1 + 1.9f * s)) * std::pow(1 - s, 0.6f))};
        }
        for (int k = 0; k < ARMS; k++) {
            const auto& p = arm[k].p;
            V edge[2];
            for (int i = 0; i < (N - 1) * SUB; i++) {
                int j = i / SUB;
                float f = float(i % SUB) / SUB, s = float(i) / ((N - 1) * SUB);
                V q = mix(p[j], p[j + 1], f), d = norm(p[j + 1] - p[j]);
                V a = norm(cross(d, side + front * 0.3f)), b = cross(d, a);
                float twist = s * 7 + k * 1.3f + t * 0.5f, width = slice[i].width;
                V across = a * sine(twist + TAU / 4) + b * sine(twist), up = b * sine(twist + TAU / 4) - a * sine(twist);
                V c = slice[i].color;
                for (int e = 0; e < 2; e++) {
                    float sign = e ? 1.f : -1.f, frill = sine(s * 62 + t * 2.2f + k + e * 1.7f);
                    V o = q + across * (sign * width * (1 + 0.25f * frill)) + up * (0.45f * width * frill);
                    if (i) line(edge[e], o, c, c, 0.050f * R);
                    line(q, o, c * 0.20f, c * 0.45f, 0.055f * R);
                    edge[e] = o;
                }
            }
        }
        // Tentacles, each a thread with beads of light.
        std::array<V, 22> thread;
        for (int i = 0; i < 22; i++) {
            float s = i / 21.f, fade = std::pow(1 - s, 0.8f) + 0.05f;
            thread[i] = mix(skin, core, 0.25f + 0.3f * s) * (fade * (0.34f + 2.6f * wave(1 + 2 * s)));
        }
        for (const auto& rope : tentacle)
            for (int i = 1; i < 22; i++) line(rope.p[i - 1], rope.p[i], thread[i - 1], thread[i], 0.022f * R);
    }
};

// ---- everything else ----

struct Mote { V p; float size; };

static void sea(float t) {   // one value for each pixel of the screen: deep water with light coming down from far above
    for (int y = 0; y < H; y += 2) {
        float v = 1 - (y + 1.f) / H, up = ez.y + (v - 0.5f) * H / zoom;
        float d = std::exp(3.4f * up - 2.6f);
        V base = V{0.010f, 0.060f, 0.105f} * d + V{0.0012f, 0.0022f, 0.0085f};
        for (int x = 0; x < W; x += 2) {
            float s = (x + 1.f - W * 0.5f) / H;
            float a = s / (2.3f - v) * 9 + 0.6f;           // shafts fan out from one point above
            float ray = sine(a * 2.1f + t * 0.10f) + sine(a * 3.7f - t * 0.16f) + 0.7f * sine(a * 7.9f + t * 0.23f);
            ray = std::max(0.f, ray * 0.4f);
            Quad* p = &light[size_t(y) * W + x];
            p[0] = p[1] = p[W] = p[W + 1] = quad(base + V{0.006f, 0.050f, 0.070f} * (ray * ray * v * v * 0.8f));
        }
    }
}

// Bright things glow into their surroundings: three passes of a blur, on a quarter-size copy.
static std::vector<Quad> halo;
static int halo_width, halo_height;
static void bloom() {
    static std::vector<Quad> a, b;
    int w = W / 4, h = H / 4;
    a.assign(size_t(w) * h, Quad{}), b.assign(size_t(w) * h, Quad{});
    for (int y = 0; y < h; y++)
        for (int x = 0; x < w; x++) {
            Quad sum{};
            for (int j = 0; j < 4; j++) {
                const Quad* p = &light[size_t(4 * y + j) * W + 4 * x];
                sum += p[0] + p[1] + p[2] + p[3];
            }
            a[size_t(y) * w + x] = sum * (1 / 16.f);
        }
    int r = std::max(1, H / 90);
    for (int pass = 0; pass < 3; pass++) {
        auto blur = [r](const std::vector<Quad>& from, std::vector<Quad>& to, int n, int step, int lines, int stride) {
            for (int l = 0; l < lines; l++) {
                Quad sum{};
                auto at = [&](int i) { return from[size_t(l) * stride + size_t(std::clamp(i, 0, n - 1)) * step]; };
                for (int i = -r; i <= r; i++) sum += at(i);
                for (int i = 0; i < n; i++) {
                    to[size_t(l) * stride + size_t(i) * step] = sum * (1.f / (2 * r + 1));
                    sum += at(i + r + 1) - at(i - r);
                }
            }
        };
        blur(a, b, w, 1, h, w), blur(b, a, h, w, w, 1);
    }
    halo_width = w, halo_height = h, std::swap(halo, a);
}
// The blurred light at a pixel of the screen (not of the buffer).
static Quad halo_at(int x, int y) {
    float fx = std::clamp(x * 0.5f - 0.25f, 0.f, halo_width - 1.001f), fy = std::clamp(y * 0.5f - 0.25f, 0.f, halo_height - 1.001f);
    int i = int(fx), j = int(fy);
    const Quad* p = &halo[size_t(j) * halo_width + i];
    Quad top = p[0] + (p[1] - p[0]) * (fx - i), low = p[halo_width] + (p[halo_width + 1] - p[halo_width]) * (fx - i);
    return (top + (low - top) * (fy - j)) * 0.55f;
}

static volatile std::sig_atomic_t running = 1;
static void stop(int) { running = 0; }

static void put(const std::string& s) {
    for (size_t i = 0; i < s.size();) {
        ssize_t n = write(1, s.data() + i, s.size() - i);
        if (n > 0) i += size_t(n);
        else if (!running || n == 0) return;
    }
}

int main(int argc, char** argv) {
    long frames = argc > 1 ? std::atol(argv[1]) : 0;
    std::signal(SIGINT, stop);
    std::signal(SIGTERM, stop);
    std::signal(SIGPIPE, stop);

    // They stand around a circle that the camera slowly goes round.
    const V pink{1.00f, 0.28f, 0.62f}, gold{1.00f, 0.66f, 0.22f}, cyan{0.16f, 0.80f, 1.00f}, violet{0.55f, 0.34f, 1.00f},
        mint{0.25f, 1.00f, 0.72f}, coral{1.00f, 0.42f, 0.26f};
    make_tables();
    std::vector<Jelly> bloom_of(6);
    const float turn[] = {0.00f, 0.19f, 0.36f, 0.50f, 0.68f, 0.84f}, high[] = {0.75f, 1.35f, -0.1f, 1.0f, 1.5f, 0.2f};
    const float size[] = {1.12f, 0.74f, 0.95f, 1.18f, 0.70f, 0.90f};
    const V skins[] = {violet, cyan, pink, cyan, coral, violet}, cores[] = {pink, mint, gold, violet, gold, cyan};
    for (int i = 0; i < 6; i++) {
        Jelly& j = bloom_of[i];
        float a = turn[i] * TAU, ring = i % 2 ? 3.0f : 2.5f;
        j.home = {ring * std::sin(a), high[i], -ring * std::cos(a)};
        j.skin = skins[i], j.core = cores[i], j.R = size[i];
        j.period = 2.5f + 1.1f * size[i], j.offset = fract(i * 0.618f);
        j.start(0);
    }
    std::vector<Mote> motes(700);
    for (Mote& m : motes) m = {V{rnd() * 14 - 7, rnd() * 10 - 5, rnd() * 14 - 7}, 0.4f + 1.6f * rnd() * rnd()};

    std::array<float, 2048> film;     // how bright light looks on the screen
    for (int i = 0; i < 2048; i++) film[i] = 255 * std::pow(1 - std::exp(-1.9f * (i + 0.5f) * (i + 0.5f) * 1e-6f), 1 / 2.2f);

    // Let the ropes find their shape before the first frame.
    constexpr float DT = 1 / 60.f;
    float sim = 0;
    auto advance = [&](float to) {
        for (; sim < to; sim += DT)
            for (Jelly& j : bloom_of) j.step(sim, DT);
    };
    constexpr float WARM = 9;
    advance(WARM);

    put("\x1b[?1049h\x1b[?25l\x1b[2J");  // alternate screen, hide cursor
    using clk = std::chrono::steady_clock;
    auto start = clk::now();
    int pc = 0, pr = 0;
    for (long f = 0; running && (!frames || f < frames); f++) {
        auto t0 = clk::now();
        float t = WARM + std::chrono::duration<float>(t0 - start).count();
        if (t - sim > 0.25f) sim = t - 0.25f;   // after a pause, do not catch up
        float dt = std::max(0.f, t - sim);
        advance(t);

        winsize ws{};
        ioctl(1, TIOCGWINSZ, &ws);
        int C = ws.ws_col ? ws.ws_col : 120, R = ws.ws_row ? ws.ws_row : 40;
        W = C * 2, H = R * 4;            // a cell holds two pixels, a pixel four samples
        zoom = 0.86f * std::min(float(H), W * 0.72f);
        light.resize(size_t(W) * H);

        float az = 0.35f + t * 0.065f;
        eye = V{6.9f * std::sin(az), -0.55f + 0.5f * std::sin(t * 0.07f), -6.9f * std::cos(az)};
        ez = norm(V{0, 0.05f, 0} - eye), ex = norm(cross(V{0, 1, 0}, ez)), ey = cross(ez, ex);

        sea(t);
        for (const Jelly& j : bloom_of) j.draw(t);
        std::array<V, 6> shine;       // what each jellyfish casts on the plankton
        for (int i = 0; i < 6; i++) {
            const Jelly& j = bloom_of[i];
            shine[i] = mix(j.skin, j.core, 0.4f) * ((0.25f + 0.9f * j.wave(1)) * j.R);
        }
        for (Mote& m : motes) {
            m.p += current(m.p, t) * dt;
            if (m.p.y < -5) m.p.y += 10;
            m.p.x += m.p.x < -7 ? 14 : m.p.x > 7 ? -14 : 0, m.p.z += m.p.z < -7 ? 14 : m.p.z > 7 ? -14 : 0;
            V c = V{0.05f, 0.11f, 0.14f};
            for (int i = 0; i < 6; i++) {
                V d = m.p - bloom_of[i].pos;
                c += shine[i] * (1 / (0.35f + dot(d, d) * 1.6f));
            }
            V q = view(m.p);
            if (q.z > 0.5f) {
                float s = zoom / q.z, e = std::min(5.f, 0.0011f * m.size * s * s);
                splat(W * 0.5f + q.x * s, H * 0.5f - q.y * s, through_water(c, q.z) * e);
            }
        }
        bloom();

        // Upper half block: foreground = top pixel, background = bottom pixel.
        std::string out;
        out.reserve(size_t(C) * R * 42);
        out = "\x1b[?2026h";                        // synchronized update
        if (C != pc || R != pr) out += "\x1b[2J";
        pc = C, pr = R;
        auto pixel = [&](int x, int y) {
            const Quad* p = &light[size_t(2 * y) * W + 2 * x];
            V c = vec((p[0] + p[1] + p[W] + p[W + 1]) * 0.25f + halo_at(x, y));
            float grey = (c.x + c.y + c.z) / 3;
            auto vivid = [grey](float v) { return std::max(0.f, grey + (v - grey) * 1.45f); };
            c = {vivid(c.x), vivid(c.y), vivid(c.z)};
            float white = std::max(0.f, std::max({c.x, c.y, c.z}) - 1.0f) * 0.16f;  // very bright light looks white
            float sx = (x + 0.5f) / C - 0.5f, sy = (y + 0.5f) / (2 * R) - 0.5f, shade = 1 - 0.75f * (sx * sx + sy * sy);
            float dither = fract(52.9829189f * fract(0.06711056f * x + 0.00583715f * y));
            auto b = [&](float v) {   // the curve is steep near black, so the table is spaced by square root
                return std::min(255, int(film[std::min(2047, int(std::sqrt((v + white) * shade) * 1000))] + dither));
            };
            return b(c.x) << 16 | b(c.y) << 8 | b(c.z);
        };
        auto number = [&](int n) {
            if (n > 99) out += char('0' + n / 100);
            if (n > 9) out += char('0' + n / 10 % 10);
            out += char('0' + n % 10);
        };
        auto color = [&](int kind, int c) {
            out += kind == 38 ? "\x1b[38;2;" : "\x1b[48;2;";
            number(c >> 16), out += ';', number(c >> 8 & 255), out += ';', number(c & 255), out += 'm';
        };
        for (int y = 0; y < R; y++) {
            out += "\x1b[" + std::to_string(y + 1) + ";1H";
            int fg = -1, bg = -1;
            for (int x = 0; x < C; x++) {
                int a = pixel(x, 2 * y), b = pixel(x, 2 * y + 1);
                if (a != fg) color(38, fg = a);
                if (b != bg) color(48, bg = b);
                out += "\u2580";
            }
        }
        out += "\x1b[0m\x1b[?2026l";
        put(out);
        std::this_thread::sleep_until(t0 + std::chrono::microseconds(16667));
    }
    put("\x1b[0m\x1b[?25h\x1b[?1049l");             // restore the terminal
}
` },
  { name: 'Word count (C++23)', lang: 'cpp', stdin: 'the quick brown fox jumps over the lazy dog the end', code: String.raw`#include <algorithm>
#include <iostream>
#include <map>
#include <print>
#include <ranges>
#include <string>
#include <vector>

int main() {
    std::map<std::string, int> count;
    for (std::string w; std::cin >> w;) ++count[w];

    std::vector<std::pair<std::string, int>> words(count.begin(), count.end());
    std::ranges::stable_sort(words, std::greater{}, [](auto& p) { return p.second; });

    for (auto& [word, n] : words | std::views::take(5))
        std::println("{:<8} {}", word, std::string(n, '#'));
}
` },
  { name: 'Mandelbrot (C23)', lang: 'c', code: String.raw`#include <stdio.h>

int main(void) {
    for (double y = -1.2; y <= 1.2; y += 0.1) {
        for (double x = -2.1; x <= 0.7; x += 0.045) {
            double a = 0, b = 0;
            int n = 0;
            while (n < 80 && a * a + b * b < 4) {
                double t = a * a - b * b + x;
                b = 2 * a * b + y, a = t, n++;
            }
            putchar(" .:-=+*%@#"[n * 9 / 80]);
        }
        putchar('\n');
    }
}
` },
  { name: 'Exceptions and coroutines', lang: 'cpp', code: String.raw`#include <generator>
#include <print>
#include <stdexcept>

std::generator<int> squares(int limit) {
    for (int i = 1;; ++i) {
        if (i * i > limit) throw std::out_of_range("past the limit");
        co_yield i * i;
    }
}

int main() {
    try {
        for (int s : squares(50)) std::println("{}", s);
    } catch (const std::exception& e) {
        std::println("caught: {}", e.what());
    }
}
` },
  { name: 'A compile error', lang: 'cpp', code: String.raw`#include <string>
#include <vector>

int main() {
    std::vector<std::string> names{"Ada", "Grace"};
    int first = names[0];
    names.push(42);
    return frist;
}
` },
];
