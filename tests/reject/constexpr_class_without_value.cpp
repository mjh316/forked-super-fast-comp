// error: constant
struct P { int a; }; constexpr P f(int n) { if (n) return {n}; } constexpr P v = f(0); int main() { return v.a; }
