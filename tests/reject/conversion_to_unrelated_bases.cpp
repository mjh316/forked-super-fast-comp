// error: ambiguous
struct A {}; struct B {}; struct C : A, B {}; C g; struct P { operator C*() const { return &g; } };
int f(const A*) { return 1; } int f(B*) { return 2; } int main() { return f(P{}); }
