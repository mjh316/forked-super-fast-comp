// with: -mavx2
#include <immintrin.h>
struct V { __m256 x, y, z; }; __attribute__((noinline)) struct V add(struct V a, struct V b) { a.x = _mm256_add_ps(a.x, b.x); a.y = _mm256_add_ps(a.y, b.y); a.z = _mm256_add_ps(a.z, b.z); return a; }
int main(void) { struct V a = {_mm256_set1_ps(1), _mm256_set1_ps(2), _mm256_set1_ps(3)}, b = a; for (int i = 0; i < 3; i++) b = add(b, a); return (int)_mm256_cvtss_f32(b.z) - 12; }
