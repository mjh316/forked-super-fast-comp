template <class... T> struct tup { tup(T const&...) {} static const int n = sizeof...(T); };
template <class... Buffers> class V { tup<Buffers...> bn_; public: class it; explicit V(Buffers const&... buffers); int n() const { return bn_.n; } it begin() const; };
template <class... Bn> class V<Bn...>::it { public: it operator--(int); };
template <class... Bn> V<Bn...>::V(Bn const&... bn) : bn_(bn...) {}
template <class B1, class B2, class... Bn> V<B1, B2, Bn...> cat(B1 const& b1, B2 const& b2, Bn const&... bn) { return V<B1, B2, Bn...>{b1, b2, bn...}; }
struct cb { int a; }; int main() { return cat(cb{1}, cb{2}).n() - 2; }
