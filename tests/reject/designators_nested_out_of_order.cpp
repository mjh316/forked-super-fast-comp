// error: out of order
struct I { int x, y; }; struct S { I a; int b; }; int main() { S s{.b = 1, .a.x = 2}; return s.b; }
