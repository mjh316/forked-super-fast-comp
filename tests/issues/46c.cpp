#include <compare>
struct partial_ordering { static constexpr int less = 5; }; int main() { auto x = ::std::partial_ordering::less; int y = ::partial_ordering::less; std::partial_ordering z = ::std::partial_ordering::unordered; return !(x < 0) || y != 5 || z == 0 || !std::is_eq(::std::strong_ordering::equal); }
