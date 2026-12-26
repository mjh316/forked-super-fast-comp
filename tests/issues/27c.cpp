#include <functional>
template <template <class...> class U, class T> constexpr bool s = false; template <template <class...> class U, class... A> constexpr bool s<U, U<A...>> = true; template <template <class...> class U> struct Q {}; Q<::std::function> q; Q<std::function> r;
int main() { return !(s<std::function, std::function<void()>> && !s<std::function, int> && __is_same(decltype(q), decltype(r))); }
