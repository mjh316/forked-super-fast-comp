// A member template's own parameters hide members of its class (issue 57), in the body and in default arguments.
struct A { static int f() { return 0; } };
template <class T> struct Box { static int f() { return 0; } };
struct S {
    struct Method { static int f() { return 1; } };
    template <class T> struct Tmpl { static int f() { return 1; } };
    using M = char;
    enum { N = 5 };
    int size;
    template <class M> S(M, int n = sizeof(M)) : size(n + int(sizeof(M))) {}
    template <class Method> int type() { return Method::f(); }
    template <class Tmpl> int over_template() { return Tmpl::f(); }
    template <template <class> class Tmpl> int tmpl() { return Tmpl<int>::f(); }
    template <class M> int alias() { return sizeof(M) - sizeof(int); }
    template <class M> int dflt(int n = sizeof(M)) { return n - int(sizeof(int)); }
    template <int N> int value() { return N - 3; }
    template <class... M> int pack() { return (int(sizeof(M)) + ...) - 2 * int(sizeof(int)); }
    template <class M> int lambda() { return [] { return int(sizeof(M) - sizeof(int)); }(); }
    template <class M> int outside();
    template <class T> int member_still_seen() { return sizeof(M) - 1; }
    struct Inner { template <class M> int f() { return sizeof(M) - sizeof(int); } };
};
template <class M> int S::outside() { return sizeof(M) - sizeof(int); }
struct Base { using T = char; };
template <class T> struct Derived : Base {   // here the base's member hides the class's parameter
    int f() { return sizeof(T) - 1; }
    template <class U> int g(int n = sizeof(T)) { return n - 1; }
};
int main() {
    S s(1);
    if (s.size != 2 * sizeof(int)) return 1;
    if (s.type<A>() || s.over_template<A>() || s.tmpl<Box>()) return 2;
    if (s.alias<int>() || s.dflt<int>() || s.value<3>() || s.pack<int, int>()) return 3;
    if (s.lambda<int>() || s.outside<int>() || s.member_still_seen<int>() || S::Inner{}.f<int>()) return 4;
    return Derived<int>{}.f() || Derived<int>{}.g<int>() ? 5 : 0;
}
