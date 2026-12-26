// error: only one member
union U { int a; float b; }; int main() { U u{.a = 1, .b = 2}; return u.a; }
