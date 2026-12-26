#include <compare>
namespace e { using namespace std; } namespace a { typedef std::weak_ordering wk; using weak_ordering = std::weak_ordering; } int main() { e::strong_ordering o = e::strong_ordering::less; ::a::wk w = ::a::wk::less; return !(o < 0) || !(w < 0) || a::weak_ordering::greater < 0 || a::weak_ordering(std::strong_ordering::less) > 0; }
