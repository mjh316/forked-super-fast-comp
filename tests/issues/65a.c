#include <regex.h>
static int m(const char* p, const char* s) { regex_t r; int e = regcomp(&r, p, REG_EXTENDED); if (e) return e + 100; e = regexec(&r, s, 0, 0, 0); regfree(&r); return e; }
int main(void) { return m("foo[a-c-e]bar", "foo-bar") != 100 + REG_ERANGE ? 1 : m("\\`abc", "abc") ? 2 : m("\\`abc", "`abc") != REG_NOMATCH ? 3 : m("abc\\'", "abc") ? 4 : m("abc\\'", "abc'") != REG_NOMATCH ? 5 : m("[a-c-]", "-") ? 6 : 0; }
