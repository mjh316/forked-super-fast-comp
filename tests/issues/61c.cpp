// std: c++17
#include <unistd.h>
struct Q { int v; int start() { return call(&Q::run, this); } static int call(int (*fn)(void*), void* p) { return fn(p); } [[noreturn]] void run() const noexcept; static int run(void* s) { reinterpret_cast<Q*>(s)->run(); __builtin_unreachable(); } };
void Q::run() const noexcept { _exit(v); }
int main() { Q q{0}; q.start(); return 1; }
