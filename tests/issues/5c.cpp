int main() { enum class M { a, b }; auto g = [](auto x, M m = M::b) { return x + (int)m; }; return g(1) - 2; }
