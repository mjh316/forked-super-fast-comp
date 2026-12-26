struct A { int x; int y; int z = 3; }; struct B { A a; int k; union { int u; float f; }; int w; }; struct C : A { int q; };
constexpr int f(int n) { if (n) return 1; return 2; } constexpr void g(int& r) { if (r) return; r = 2; } constexpr int h() { int r = 0; g(r); return r; }
struct D { int v; constexpr D(int a) : v(a) { if (a) return; v = 9; } }; constexpr D d0(0);
struct BF { unsigned a : 3; alignas(8) unsigned b; unsigned c : 2; };
int main() { A a{.x = 1, .z = 2}; B b{.a = {.y = 4}, .k = 2, .u = 5, .w = 6}; const int c = 5; short s{c}; static_assert(f(0) == 2 && h() == 2 && d0.v == 9); char arr[]{'a', c}; return a.x + a.z + b.a.y + b.k + b.u + b.w + s - 25 + (sizeof(BF) != 16) + arr[1] - 5; }
