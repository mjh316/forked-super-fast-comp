struct B { int a, b; }; struct D : B {}; struct W { D d; int z; }; struct V { const char* s; };
int f(const W&) { return 1; } int f(const V&) { return 2; } int main() { return f({1, 2, 3}) - 1; }
