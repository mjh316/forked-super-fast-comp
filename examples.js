const examples = [
  { id: 'blackhole', name: 'Black hole (terminal)', lang: 'cpp', options: '-std=c++17 -O3 -ffast-math -pthread', code: String.raw`// blackhole.cpp - a real-time ray-traced black hole in your terminal.
//
//   g++ -std=c++17 -O3 -ffast-math -pthread blackhole.cpp -o blackhole && ./blackhole
//
// Needs a truecolor terminal. Ctrl+C quits. Smaller font = higher resolution.
// Optional: ./blackhole 100   renders 100 frames, then exits.
//
// Every pixel is a photon traced backwards from the camera through curved
// space. Units: Schwarzschild radius = 1. The photon path obeys
//     a = -3/2 * h^2 * r_vec / r^5      (h = angular momentum)
// which reproduces the exact Schwarzschild light-bending orbit equation.

#include <algorithm>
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

static float swirl(float r, float phi, float t) {
    float a = (phi - t * 2.6f * std::pow(r, -1.5f)) / (2 * PI);   // Kepler rotation
    return 0.6f * noise(a * 10, r * 2.6f, 10) + 0.4f * noise(a * 26, r * 6.5f, 26);
}

// Light emitted by the disk at p, for a photon travelling along dir (backwards).
static V disk(V p, V dir, float r, float t, float& alpha) {
    float phi = std::atan2(p.z, p.x);
    // Inner gas laps outer gas and would wind up forever, so crossfade two
    // copies of the pattern that periodically restart.
    constexpr float T = 24;
    float c1 = std::fmod(t, T), c2 = std::fmod(t + T / 2, T);
    float w = 1 - std::fabs(2 * c1 / T - 1);
    float n = swirl(r, phi, c1) * w + swirl(r, phi + 2, c2) * (1 - w);
    n = std::clamp((n - 0.22f) * 1.8f, 0.f, 1.3f);

    float edge = std::clamp((r - R_IN) * 2.5f, 0.f, 1.f) * std::clamp((R_OUT - r) / 4.f, 0.f, 1.f);
    alpha = std::clamp(edge * (0.35f + n), 0.f, 0.96f);

    // Doppler beaming and gravitational redshift.
    float v = std::sqrt(0.5f / (r - 1));
    V vel = V{-p.z / r, 0, p.x / r} * v;
    float g = std::sqrt(1 - 1.5f / r) / (1 + dot(vel, norm(dir)));
    float heat = std::pow(R_IN / r, 0.75f) * g;
    float I = 2.3f * std::pow(R_IN / r, 1.6f) * g * g * g * (0.25f + n);
    return V{1.0f, 0.30f + 0.42f * heat, 0.06f + 0.50f * heat * heat} * I;
}

static V sky(V d) {
    V c{0.004f, 0.005f, 0.012f};
    float band = std::exp(-14 * std::pow(d.y * 0.8f + d.x * 0.45f, 2.f));
    c = c + V{0.030f, 0.022f, 0.045f} * band;
    constexpr float S = 42;
    int x = int(std::floor(d.x * S)), y = int(std::floor(d.y * S)), z = int(std::floor(d.z * S));
    float h = hash(x, y, z);
    if (h > 0.985f - 0.02f * band) {
        V o = d * S - V{x + .5f, y + .5f, z + .5f};
        float b = std::exp(-9 * dot(o, o)) * (0.3f + 1.6f * hash(y, z, x));
        float k = hash(z, x, y);
        c = c + V{0.75f + 0.25f * k, 0.85f, 1.0f - 0.3f * k} * b;
    }
    return c;
}

static V trace(V p, V v, float t) {
    V col;
    float T = 1;                       // light still getting through
    V hv = cross(p, v);
    float h2 = dot(hv, hv);
    auto acc = [&](V q) {
        float r2 = dot(q, q);
        return q * (-1.5f * h2 / (r2 * r2 * std::sqrt(r2)));
    };
    for (int i = 0; i < 400; i++) {
        float r = std::sqrt(dot(p, p));
        if (r < 1.01f) return col;     // swallowed by the horizon
        if (r > 32 && dot(p, v) > 0) break;
        float dt = std::clamp(0.09f * (r - 0.6f), 0.03f, 1.4f);
        V vm = v + acc(p) * (dt / 2);  // leapfrog
        V q = p + vm * dt;
        v = vm + acc(q) * (dt / 2);
        if (p.y * q.y < 0) {           // crossed the disk plane
            V m = p + (q - p) * (p.y / (p.y - q.y));
            float rr = std::sqrt(dot(m, m));
            if (rr > R_IN && rr < R_OUT) {
                float a;
                V e = disk(m, vm, rr, t, a);
                col = col + e * (T * a);
                T *= 1 - a;
                if (T < 0.02f) return col;
            }
        }
        p = q;
    }
    return col + sky(norm(v)) * T;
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

        std::vector<V> img(size_t(W) * H);
        std::atomic<int> next{0};
        auto work = [&] {
            for (int y; (y = next++) < H;)
                for (int x = 0; x < W; x++) {
                    V c;
                    for (int s = 0; s < 2; s++) {   // 2x antialiasing
                        float u = (x + 0.25f + 0.5f * s - W / 2.f) * scale;
                        float w = (H / 2.f - y - 0.25f - 0.5f * s) * scale;
                        V q = trace(cam, norm(fwd + right * u + up * w), t);
                        // Tone-map per sample so bright edges stay smooth.
                        c = c + V{1 - std::exp(-1.5f * q.x), 1 - std::exp(-1.5f * q.y),
                                  1 - std::exp(-1.5f * q.z)} * 0.5f;
                    }
                    img[size_t(y) * W + x] = c;
                }
        };
        std::vector<std::thread> pool;
        for (unsigned i = 1; i < nt; i++) pool.emplace_back(work);
        work();
        for (auto& th : pool) th.join();

        // Upper half block: foreground = top pixel, background = bottom pixel.
        std::string out = "\x1b[?2026h";            // synchronized update
        if (C != pc || R != pr) out += "\x1b[2J";
        pc = C; pr = R;
        auto rgb = [](V c) {
            auto b = [](float v) { return int(255 * std::pow(std::clamp(v, 0.f, 1.f), 1 / 2.2f)); };
            return b(c.x) << 16 | b(c.y) << 8 | b(c.z);
        };
        auto color = [&](int kind, int c) {
            out += "\x1b[" + std::to_string(kind) + ";2;" + std::to_string(c >> 16) + ';' +
                   std::to_string(c >> 8 & 255) + ';' + std::to_string(c & 255) + 'm';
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
        std::this_thread::sleep_until(t0 + std::chrono::milliseconds(33));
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
