#include <sys/stat.h>
int main() { struct stat { int k = 4; }; static constexpr int stat = 3; enum { e2 = 5 }; auto f = [](int a = e2) { return a; }; struct stat q; return f() - 5 + q.k - 4 + stat - 3; }
