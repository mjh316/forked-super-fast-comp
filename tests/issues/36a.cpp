template <class T> struct B {}; template <class T> struct A {}; template <class T> struct C { A<struct B<T>> v; A<class B<T>> w; }; A<struct B<int>> x; template <class T> void f(A<struct B<T>>) {}
int main() { C<int> c; f<int>(c.v); f<int>(x); }
