#include <regex.h>
#ifndef REG_ESIZE
#error size
#endif
static int rc(const char* p, int f) { regex_t r; int e = regcomp(&r, p, f); if (!e) regfree(&r); return e; }
int main(void) { if (rc("a{1,40000}", REG_EXTENDED) != REG_ESIZE) return 1; if (rc("a{40000", REG_EXTENDED) != REG_EBRACE) return 2; if (rc("a{1,2,40000}", REG_EXTENDED) != REG_BADBR) return 3; if (rc("a\\{1,40000\\}", 0) != REG_ESIZE) return 4; if (rc("\\{40000\\}", 0) != REG_BADRPT) return 5; if (rc("id{123456:foo}", REG_EXTENDED) == REG_ESIZE) return 6; return 0; }
