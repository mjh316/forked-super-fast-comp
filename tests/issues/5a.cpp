#include <cstdint>
int main() { enum class Mode : std::uint8_t { lo, hi }; enum P { p1 = 4 }; struct L { int v = 3; }; auto g = [](int x, Mode m = Mode::hi) { return x + static_cast<int>(m); }; auto h = [](P p = p1, L l = L{}, L k = {}) { return p + l.v + k.v; }; return g(1) == 2 && h() == 10 && g(1, Mode::lo) == 1 ? 0 : 1; }
