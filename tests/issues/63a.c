#include <regex.h>
static int rc(const char* p) { regex_t r; int e = regcomp(&r, p, REG_EXTENDED); if (!e) regfree(&r); return e; }
int main(void) { return rc("a{1,2147483648}") == REG_ESUBREG || rc("a{1,4294967296}") == REG_ESUBREG || !rc("a{1,2147483647}") || !rc("a{1,32768}") || !rc("a{1,100000}") || rc("a{1,200}") || rc("a{2,}"); }
