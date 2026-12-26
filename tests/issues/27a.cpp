#include <functional>
#include <type_traits>
template <template <class...> class TT> struct Q {};
template <class T, template <class...> class U> constexpr bool is_spec = false;
template <class... A, template <class...> class U> constexpr bool is_spec<U<A...>, U> = true;
int main() { Q<std::function> q; (void)q; return is_spec<std::function<void()>, std::function> && !is_spec<int, std::function> ? 0 : 1; }
