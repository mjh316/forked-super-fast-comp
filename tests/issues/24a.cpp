#include <utility>
namespace hana { namespace ext { namespace std { struct integer_sequence_tag; } } template <class T, class = void> struct tag_of; template <class T, T... v> struct tag_of<std::integer_sequence<T, v...>> { using type = ext::std::integer_sequence_tag; }; template <class T> struct impl; template <> struct impl<ext::std::integer_sequence_tag> { static int f() { return 0; } }; }
int main() { return hana::impl<hana::tag_of<std::integer_sequence<int, 1>>::type>::f(); }
