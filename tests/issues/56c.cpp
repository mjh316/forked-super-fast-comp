#ifdef __x86_64__
#include <immintrin.h>
union U { __m128 v; float f[4]; };
struct alignas(64) Z { int a[0]; int b[0]; };
__attribute__((noinline)) U make(float a) { U u; u.v = _mm_set1_ps(a); return u; }
__attribute__((noinline)) void copy(Z* d, const Z* s) { *d = *s; }
int main() { U (*volatile p)(float) = make; U u = p(3); Z a[2], b[2]; copy(a, b); return u.f[0] != 3 || u.f[3] != 3 || (sizeof(Z) && sizeof(Z) != 64); }
#else
int main() {}
#endif
