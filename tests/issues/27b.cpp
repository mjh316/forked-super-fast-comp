#include <functional>
#include <cstdio>
template <class T, template <class...> class U> constexpr bool a = false;
template <class... A, template <class...> class U> constexpr bool a<U<A...>, U> = true;
template <class T> struct s { static constexpr int v = 0; };
template <template <class...> class U, class... A> struct s<U<A...>> { static constexpr int v = sizeof...(A); };
template <template <class...> class U, class... A> int g(U<A...>) { return 7; }
template <class T> struct my {};
int main() { std::function<void()> f; std::printf("%d %d %d %d %d %d\n", a<std::function<void()>, std::function>, a<my<int>, my>, a<std::move_only_function<int(int)>, std::move_only_function>, s<std::function<int()>>::v, g(f), a<std::function<int()>, my>); }
