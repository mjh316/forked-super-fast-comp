struct N { int v; }; struct pr { N* p; operator N*() const { return p; } };
struct idx { static int f(N* x) { return 1; } static int f(const N* x) { return 2; } };
struct pr2 { N* p; operator N* const&() const { return p; } };
template <class T> struct al { typedef T* pointer; typedef const T* const_pointer; };
template <class A> struct nd { typedef typename al<N>::pointer ip; typedef typename al<N>::const_pointer cp; static int f(ip x) { return 1; } static int f(cp x) { return 2; } };
int main() { pr p{}; pr2 q{}; return idx::f(p) * 10 + idx::f(q) + nd<int>::f(p) - 12; }
