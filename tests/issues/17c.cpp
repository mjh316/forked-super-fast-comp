struct A {}; struct B : A {}; struct C : B {}; C g; struct P { operator C*() const { return &g; } }; struct I { operator int*() const { return nullptr; } };
int f(const B*) { return 1; } int f(A*) { return 2; } int k(bool) { return 1; } int k(const void*) { return 2; } int v(const int*) { return 1; } int v(const volatile int*) { return 2; }
int main() { return f(P{}) != 1 || k(I{}) != 2; }
