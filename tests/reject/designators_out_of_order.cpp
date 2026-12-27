// error: is out of order
struct P { int a; int b; };
int main() { P p{.b = 1, .a = 2}; return p.a; }
