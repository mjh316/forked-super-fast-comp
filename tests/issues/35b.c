typedef long E; enum Bar { b1 = 1 }; typedef enum Bar Foo; enum Foo { f1 = 7, f2 = 1000 }; enum Foo* p;
int main(void) { enum E { a = 2 }; E v = 1L << 40; enum E w = a; { enum E { z = 9 }; enum E q = z; E t = 1L << 40; if (q != 9 || !t) return 1; } Foo o = b1; enum Foo q = f2; p = &q; return sizeof(E) != sizeof(long) || v != 1L << 40 || w != 2 || o + *p != 1001; }
