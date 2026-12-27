// Maps and sets with number, enum and pointer keys change their layout as they grow and shrink: compare every step
// with the same container under a comparator of our own, which has another layout.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <iterator>
#include <map>
#include <random>
#include <set>
#include <string>
#include <utility>

template <class C> struct Same {
    template <class K> bool operator()(const K& a, const K& b) const { return C()(a, b); }
};
struct alignas(16) Wide { int v = 0; Wide() = default; Wide(int x) : v(x) {} bool operator==(const Wide&) const = default; };
enum class Color : unsigned char { none };
static int objects[256];

#define CHECK(c) do { if (!(c)) { std::printf("line %d: %s\n", __LINE__, #c); std::exit(1); } } while (0)

template <class A, class B> void same(const A& a, const B& b) {
    CHECK(a.size() == b.size());
    CHECK(a.empty() == b.empty());
    auto x = a.begin();
    for (auto y = b.begin(); y != b.end(); ++x, ++y) CHECK(*x == *y);
    CHECK(x == a.end());
    auto rx = a.rbegin();
    for (auto y = b.rbegin(); y != b.rend(); ++rx, ++y) CHECK(*rx == *y);
    CHECK(rx == a.rend());
}
template <class A, class B, class IA, class IB> void same_place(const A& a, const B& b, IA x, IB y) {
    CHECK((x == a.end()) == (y == b.end()));
    if (y != b.end()) CHECK(*x == *y);
    CHECK(std::distance(a.begin(), typename A::const_iterator(x)) == std::distance(b.begin(), typename B::const_iterator(y)));
}

template <class A, class B, class Key, class Make> void fuzz(Key key, Make make, unsigned seed) {
    std::mt19937 rng(seed);
    for (int limit : {1, 2, 3, 6, 7, 8, 29, 30, 60, 250}) {
        A a, a2; B b, b2;
        for (int step = 0; step < 1500; step++) {
            auto k = key(rng() % 256);
            bool grow = (int)b.size() < limit && (step / (limit * 3) % 2 == 0 || rng() % 3 == 0);
            if (grow) {
                auto v = make(k, step);
                switch (rng() % 4) {
                case 0: a.insert(a.lower_bound(k), v); b.insert(b.lower_bound(k), v); break;
                case 1: a.insert(a.end(), v); b.insert(b.end(), v); break;
                case 2: a.insert(a.begin(), v); b.insert(b.begin(), v); break;
                default: a.insert(v); b.insert(v);
                }
            } else if (!b.empty()) {
                int at = rng() % b.size();
                auto x = std::next(a.begin(), at); auto y = std::next(b.begin(), at);
                switch (rng() % 3) {
                case 0: x = a.erase(x); y = b.erase(y); same_place(a, b, x, y); break;
                case 1: CHECK(a.erase(k) == b.erase(k)); break;
                default: { auto n = a.extract(x); auto m = b.extract(y); a.insert(std::move(n)); b.insert(std::move(m)); }
                }
            }
            same_place(a, b, a.find(k), b.find(k));
            same_place(a, b, a.lower_bound(k), b.lower_bound(k));
            same_place(a, b, a.upper_bound(k), b.upper_bound(k));
            CHECK(a.count(k) == b.count(k));
            if (step % 7 == 0) same(a, b);
            switch (rng() % 60) {
            case 0: a2 = a; b2 = b; same(a2, b2); break;
            case 1: std::swap(a, a2); std::swap(b, b2); break;
            case 2: a2 = std::move(a); b2 = std::move(b); a.clear(); b.clear(); same(a2, b2); break;
            case 3: a.merge(a2); b.merge(b2); same(a2, b2); break;
            case 4: { A c(a); same(c, b); break; }
            }
            same(a, b);
        }
    }
}
template <class K, class C, class Key> void all(Key key) {
    auto pair = [](K k, int v) { return std::pair<const K, int>(k, v); };
    auto wide = [](K k, int v) { return std::pair<const K, Wide>(k, Wide(v)); };
    auto text = [](K k, int v) { return std::pair<const K, std::string>(k, std::string(v % 40, 'x')); };
    auto only = [](K k, int) { return k; };
    fuzz<std::map<K, int, C>, std::map<K, int, Same<C>>>(key, pair, 1);
    fuzz<std::map<K, Wide, C>, std::map<K, Wide, Same<C>>>(key, wide, 2);
    fuzz<std::multimap<K, std::string, C>, std::multimap<K, std::string, Same<C>>>(key, text, 3);
    fuzz<std::set<K, C>, std::set<K, Same<C>>>(key, only, 4);
    fuzz<std::multiset<K, C>, std::multiset<K, Same<C>>>(key, only, 5);
}

int main() {
    all<char, std::less<char>>([](int i) { return (char)i; });
    all<int, std::greater<int>>([](int i) { return i % 3 ? i * 1000003 : i - 128; });
    all<unsigned long, std::less<>>([](int i) { return i ? ~0ul / i : 0ul; });
    all<double, std::less<double>>([](int i) { return i == 255 ? HUGE_VAL : (i - 100) / 8.0; });
    all<Color, std::less<Color>>([](int i) { return (Color)i; });
    all<int*, std::less<int*>>([](int i) { return objects + i; });
    // iterators and references stay valid while the map grows past each layout
    std::map<int, int> m;
    auto first = m.emplace(0, 7).first;
    int& ref = first->second;
    for (int i = 1; i < 100; i++) {
        m[i] = i;
        CHECK(&first->second == &ref && ref == 7 && std::next(first)->first == 1);
        CHECK(std::distance(first, m.end()) == i + 1);
    }
    for (int i = 99; i > 0; i--) { m.erase(i); CHECK(std::distance(first, m.end()) == i); }
}
