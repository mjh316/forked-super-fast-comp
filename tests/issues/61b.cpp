struct Q { int v = 7; int start() { return call(&Q::run, this); } static int call(int (*fn)(void*), void* p) { return fn(p); } void run() const {} static int run(void* s) { return static_cast<Q*>(s)->v; } };
struct P { int v = 7; void run() {} static int run(void* s) { return static_cast<P*>(s)->v; } };
int main() { int (*fp)(void*) = &P::run; P p; auto g = static_cast<int (*)(void*)>(&P::run); int (*h)(void*); h = &P::run; return Q{}.start() + fp(&p) + g(&p) + h(&p) - 28; }
