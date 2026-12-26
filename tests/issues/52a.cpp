int pick(int v) { return v; } namespace N { struct W { friend int pick(W) { return 1; } }; int cp() { return pick(0); } int cw() { return pick(W{}); } }
template <class T> void sw(T*& a, T*& b) { T* t = a; a = b; b = t; } namespace Q { template <class P> struct H { P p; friend void sw(H&, H&) {} }; inline namespace S {} } using namespace Q::S; template <class T> struct D { T* p; void swap(D& o) { sw(p, o.p); } }; Q::H<int*> h;
int main() { char x, y; D<char> a{&x}, b{&y}; a.swap(b); sw(h, h); return N::cp() || N::cw() != 1 || a.p != &y; }
