struct S { void f() {} typedef int T __attribute__((aligned(16))); }; void h() {} template <class T> int v alignas(16) = 0; void h2() {} int x alignas(8) alignas(16);
int main() { return alignof(S::T) != 16 || (unsigned long)&v<int> % 16 || (unsigned long)&x % 16 || alignof(decltype(v<int>)) == 0; }
