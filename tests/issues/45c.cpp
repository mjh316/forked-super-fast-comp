struct I { int x, y; }; struct S { I a; int b; }; int main() { S t{.a = {.x = 1}, .b = 2}; struct { union { int p; float q; }; int r; } z{.p = 3, .r = 4}; return t.a.x + t.b - 3 + z.p + z.r - 7; }
