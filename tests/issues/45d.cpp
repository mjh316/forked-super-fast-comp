#include <string>
struct P { int a; }; constexpr P f(int n) { P p{n}; if (n > 3) return p; for (int i = 0; i < n; ++i) if (i == 2) return {i}; return P{7}; } constexpr P g() { try { return {1}; } catch (...) { throw; } } constexpr P sw(int n) { switch (n) { case 1: return {1}; default: return {2}; } } constexpr std::string st(int n) { if (n) { return "a"; } else return "b"; }
static_assert(f(5).a == 5 && f(3).a == 2 && f(0).a == 7 && g().a == 1 && sw(1).a == 1 && sw(4).a == 2 && st(1) == "a" && st(0) == "b"); int main() {}
