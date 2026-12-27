#include <ostream>
#include <type_traits>
namespace d { template <class T> concept Out = requires(std::ostream& o, T t) { o << t; }; template <class T> concept HasIt = requires(T t) { t.begin(); }; }
template <class T> requires(!std::is_function_v<std::remove_pointer_t<T>> && !std::is_enum_v<T> && d::Out<T>) int show(T) { return 1; }
template <class T> requires(std::is_function_v<std::remove_pointer_t<T>>) int show(T) { return 2; }
template <class T> requires(std::is_enum_v<T> && !d::Out<T>) int show(T) { return 3; }
template <class T> requires(d::HasIt<T> && !d::Out<T>) int show(const T&) { return 4; }
template <class T> requires(!d::Out<T> && !d::HasIt<T> && !std::is_enum_v<T>) int show(const T&) { return 5; }
template <> int show<char>(char) { return 6; } template <> int show<char*>(char*) { return 7; } template <> int show<const char*>(const char*) { return 8; }
enum class Q { a };
int main() { char c[2] = "x"; return show('a') + show(c + 0) + show("x") + show(1) + show(Q::a) - 25; }
