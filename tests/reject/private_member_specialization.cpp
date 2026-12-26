// error: private
class B { template <int N> static int f() { return N; } }; int main() { B b; int (*p)() = b.template f<3>; return p() - 3; }
