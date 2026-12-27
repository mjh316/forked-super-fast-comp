template <class T> T&& dv() noexcept;
struct all_fn { template <class T> constexpr T operator()(T&& t) const { return t; } }; inline constexpr all_fn all{};
template <class R> using all_t = decltype(all(dv<R>()));
template <class T> struct view { static_assert(!__is_same(T, void)); T p; };
template <class A> auto wrap(A&& a) -> view<all_t<A>> { return {a}; }
int main() { return wrap(3).p - 3; }
