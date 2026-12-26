// with: -mavx2
#include <immintrin.h>
#include <cstdio>
#include <cstring>
struct V3 { __m256 x, y, z; }; struct M { V3 a; __m256 t[2]; }; struct P { __m128 a; __m256 b; }; struct Q { __m128i a, b; }; struct U { union { __m256 v; float f[8]; }; __m256 w; }; struct R { __m256 a; float k; }; struct E { struct {} e; __m256 a, b; }; struct Big { __m256 a[9]; __m256 b; };
template <class T> __attribute__((noinline)) T cp(const T& x) { T y = x; T z = y; return z; } template <class T> __attribute__((noinline)) void sw(T& a, T& b) { T t = a; a = b; b = t; }
template <class T> int chk(int seed) { alignas(64) unsigned char ba[sizeof(T)], bb[sizeof(T)]; for (unsigned i = 0; i < sizeof(T); ++i) ba[i] = (unsigned char)(i * 7 + seed), bb[i] = (unsigned char)(i * 13 + seed + 1); T a, b; std::memcpy((void*)&a, ba, sizeof a); std::memcpy((void*)&b, bb, sizeof b); T c = cp(a); sw(a, b); int r = 0; r += std::memcmp(&b, ba, sizeof(T)) != 0; r += std::memcmp(&a, bb, sizeof(T)) != 0; r += std::memcmp(&c, ba, sizeof(T)) != 0; return r; }
int main() { int r = chk<V3>(1) + chk<M>(2) + chk<Q>(4) + chk<U>(5) + chk<Big>(8); P p{_mm_set1_ps(1), _mm256_set1_ps(2)}; P q = cp(p); r += _mm_cvtss_f32(q.a) != 1 || _mm256_cvtss_f32(q.b) != 2; R s{_mm256_set1_ps(3), 4}; R u = cp(s); r += _mm256_cvtss_f32(u.a) != 3 || u.k != 4; E e; e.a = _mm256_set1_ps(5); e.b = _mm256_set1_ps(6); E g = cp(e); r += _mm256_cvtss_f32(g.a) != 5 || _mm256_cvtss_f32(g.b) != 6; std::printf("bad %d\n", r); return r; }
