typedef union { __attribute__((__aligned__(8))) int a __attribute__((__vector_size__(8))); int b __attribute__((__vector_size__(8))) __attribute__((__may_alias__)); long c; } U;
struct S { __attribute__((aligned(16))) int a __attribute__((vector_size(16))); float f __attribute__((vector_size(16))), g; };
int main(void) { U u; u.a[0] = 1; u.a[1] = 2; struct S s; s.f[3] = 1; return u.b[0] - 1 + (int)(u.c >> 32) - 2 + (sizeof(U) != 8) + (sizeof(s.f) != 16); }
