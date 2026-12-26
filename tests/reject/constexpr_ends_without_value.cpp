// error: must be initialized by a constant expression
constexpr int pick(int n) { if (n > 0) return n; }
constexpr int v = pick(0);
int main() { return v; }
