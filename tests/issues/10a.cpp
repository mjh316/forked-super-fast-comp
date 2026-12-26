#include <type_traits>
template <class T> struct Base { static_assert(sizeof(T) == 0, "no"); }; struct X {}; struct Probe : std::is_base_of<Base<X>, X> {}; template <class T> bool f() { return std::is_base_of<Base<T>, T>::value || std::is_base_of_v<Base<T>, T> || __is_base_of(Base<T>, T); } template <class T> int g() { Base<T>* p = nullptr; return p != nullptr; }
struct Y : X {}; static_assert(std::is_base_of_v<X, Y> && !std::is_base_of_v<Y, X>);
int main() { return Probe::value || f<X>() || g<X>(); }
