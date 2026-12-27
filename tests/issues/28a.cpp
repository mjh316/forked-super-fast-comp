struct B { template <bool X> static int call(int a) { return a + X; } };
template <class T> int g() { T b; int (*f)(int) = &b.template call<false>; int (*h)(int) = b.template call<true>; return f(0) + h(-1); }
int main() { B b; B* q = &b; int (*f)(int) = &b.call<false>; int (*h)(int) = q->call<false>; return f(0) + h(0) + g<B>(); }
