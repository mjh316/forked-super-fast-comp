#include <cstdlib>
#include <unistd.h>
static int call(int (*fn)(void*), void* p) { return fn(p); }
struct Q { int v; int start(); [[noreturn]] void run() const noexcept; static int run(void* self) noexcept { static_cast<Q*>(self)->run(); __builtin_unreachable(); } };
int Q::start() { return call(&Q::run, this); }
void Q::run() const noexcept { _exit(v); }
int main() { Q q{0}; q.start(); return 1; }
