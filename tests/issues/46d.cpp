#include <compare>
namespace n { struct weak_ordering { int q = 4; weak_ordering() = default; weak_ordering(int a) : q(a) {} }; using std::strong_ordering; } int main() { n::weak_ordering w(9); auto s = n::strong_ordering::greater; auto t = std::weak_ordering::less; return w.q != 9 || !(s > 0) || !(t < 0) || n::weak_ordering{}.q != 4; }
