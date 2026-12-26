// error: out of order
struct I { int x, y; }; struct S { I a; int b; }; int main() { S t{.a.y = 1, .a.x = 2}; return t.b; }
