// Tuples of different types compare through <=>, so an unordered element makes <= and >= false, not only < and >.
#include <array>
#include <compare>
#include <limits>
#include <string>
#include <tuple>
#include <utility>

template <class A, class B> bool unordered(const A& a, const B& b) {
    return !(a < b) && !(a > b) && !(a <= b) && !(a >= b) && !(a == b) && a != b && !(b < a) && !(b > a) && !(b <= a) &&
           !(b >= a) && (a <=> b) == std::partial_ordering::unordered;
}
template <class A, class B> bool less(const A& a, const B& b) {
    return a < b && a <= b && !(a > b) && !(a >= b) && b > a && b >= a && !(b < a) && !(b <= a) && a != b;
}
template <class A, class B> bool same(const A& a, const B& b) {
    return a == b && a <= b && a >= b && !(a < b) && !(a > b) && b <= a && b >= a && !(a != b);
}

struct OnlyLess {
    int v;
    friend bool operator<(const OnlyLess& a, const OnlyLess& b) { return a.v < b.v; }
    friend bool operator<(const OnlyLess& a, int b) { return a.v < b; }
    friend bool operator<(int a, const OnlyLess& b) { return a < b.v; }
};

int main() {
    volatile double zero = 0;
    double nan = zero / zero;
    using std::array, std::pair, std::tuple;

    if (!unordered(tuple<double>{nan}, tuple<double>{1.0})) return 1;
    if (!unordered(tuple<double>{nan}, tuple<float>{1.0f})) return 2;
    if (!unordered(tuple<int, double>{1, nan}, tuple<long, float>{1, 1.0f})) return 3;
    if (!unordered(std::tie(nan), tuple<double>{1.0})) return 4;
    if (!unordered(tuple<int, double>{1, nan}, pair<int, double>{1, 1.0})) return 5;
    if (!unordered(tuple<double>{nan}, array<double, 1>{1.0})) return 6;

    // An element before the NaN decides.
    if (!less(tuple<int, double>{1, nan}, tuple<long, float>{2, 1.0f})) return 7;
    if (!less(tuple<int, double>{1, nan}, pair<int, double>{2, 1.0})) return 8;

    if (!less(tuple<int, double>{1, 1.0}, tuple<long, float>{1, 2.0f})) return 9;
    if (!same(tuple<int, double>{1, 2.0}, tuple<long, float>{1, 2.0f})) return 10;
    if (!less(tuple<std::string>{"a"}, tuple<const char*>{"b"})) return 11;
    if (!same(tuple<std::string>{"a"}, tuple<const char*>{"a"})) return 12;
    if (!same(tuple<int, int>{1, 2}, array<int, 2>{1, 2})) return 13;

    // Elements with only operator<.
    tuple<OnlyLess> a{{1}};
    tuple<int> b{2}, c{1};
    if (!(a < b) || !(a <= b) || a > b || a >= b) return 14;
    if (a < c || !(a <= c) || a > c || !(a >= c)) return 15;

    static_assert(tuple<int>{1} <= tuple<long>{1} && !(tuple<int>{2} <= tuple<long>{1}));
    static_assert(!(tuple<double>{std::numeric_limits<double>::quiet_NaN()} <= tuple<float>{1.0f}));
}
