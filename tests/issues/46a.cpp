#include <compare>
namespace Lib { struct strong_ordering { int value; }; struct weak_ordering { int m; std::weak_ordering get() const { return std::weak_ordering::less; } operator std::partial_ordering() const { return std::partial_ordering::less; } }; enum class partial_ordering { x = 3 }; strong_ordering in(int v) { return strong_ordering{v}; } }
int get(Lib::strong_ordering s) { return s.value; } struct partial_ordering { std::partial_ordering o() const; int z = 1; };
int main() { return get(Lib::strong_ordering{7}) == 7 && Lib::weak_ordering{1}.get() < 0 && int(Lib::partial_ordering::x) == 3 && Lib::in(2).value == 2 && partial_ordering{}.z == 1 ? 0 : 1; }
