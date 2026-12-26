#include <mmintrin.h>
#ifndef __MMX__
#error mmx
#endif
int main(void) { __m64 x = _mm_set_pi16(1, 2, 3, 4), c = _mm_cvtsi32_si64(1); __m64 r = _mm_sll_pi16(x, c); r = _mm_sll_pi32(r, c); r = _mm_sll_si64(r, c); r = _mm_srl_pi16(r, c); r = _mm_srl_pi32(r, c); int v = _mm_cvtsi64_si32(r); _mm_empty(); return v != ((((3u << 16 | 4) << 3 & 0xfffefffe) >> 1 & 0x7fff7fff) >> 1); }
