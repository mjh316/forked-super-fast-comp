#include <compare>
namespace A { using strong_ordering = std::strong_ordering; } auto o = A::strong_ordering::less; A::strong_ordering p = A::strong_ordering::equal; int main() { return !(o < 0) || p != 0; }
