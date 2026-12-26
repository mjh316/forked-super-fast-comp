// A vector built from a forward range needs no copy or move constructor of its elements.
#include <iterator>
#include <list>
#include <ranges>
#include <string>
#include <vector>
static int live = 0, failed = 0;
struct Pin {
    int v;
    Pin(int x) : v(x) { if (x < 0) throw x; ++live; }
    Pin(const Pin&) = delete;
    Pin& operator=(const Pin&) = delete;
    ~Pin() { --live; }
};
struct Lock {   // RocksDB's ReadLock
    explicit Lock(int* p) : p_(p) { ++*p_; }
    Lock(const Lock&) = delete;
    void operator=(const Lock&) = delete;
    ~Lock() { --*p_; }
    int* const p_;
};
struct Name {
    std::string s;
    explicit Name(std::string&& x) : s(static_cast<std::string&&>(x)) {}
    Name(const Name&) = delete;
    ~Name() {}
};
struct alignas(64) Wide {
    int v;
    Wide(int x) : v(x) {}
    Wide(const Wide&) = delete;
    ~Wide() {}
};
void check(bool ok, int line) { if (!ok && !failed) failed = line; }
#define CHECK(x) check((x), __LINE__)
int main() {
    int a[5] = {1, 2, 3, 4, 5}, bad[4] = {1, 2, -7, 3};
    {
        std::vector<Pin> p(a, a + 5);
        CHECK(p.size() == 5 && p[0].v == 1 && p[4].v == 5 && live == 5);
        std::list<int> l(a, a + 3);
        std::vector<Pin> q(l.begin(), l.end());
        CHECK(q.size() == 3 && q[2].v == 3 && live == 8);
#ifdef __cpp_lib_containers_ranges
        std::vector<Pin> r(std::from_range, a);
#else
        std::vector<Pin> r(a, a + 5);
#endif
        CHECK(r.size() == 5 && r[3].v == 4 && live == 13);
        std::vector<Pin> none(a, a);
        CHECK(none.empty());
        std::vector<Pin> moved(static_cast<std::vector<Pin>&&>(p));
        CHECK(moved.size() == 5 && live == 13);
    }
    CHECK(live == 0);
    try {
        std::vector<Pin> p(bad, bad + 4);
        CHECK(false);
    } catch (int x) { CHECK(x == -7); }
    CHECK(live == 0);   // the two built before the throw are gone
    int m = 0, n = 0;
    std::vector<int*> ms{&m, &n, &m};
    {
        std::vector<Lock> locks(ms.begin(), ms.end());
        CHECK(m == 2 && n == 1);
    }
    CHECK(m == 0 && n == 0);
    std::vector<std::string> s{"a string too long for the small buffer", "b"};
    std::vector<Name> names(std::make_move_iterator(s.begin()), std::make_move_iterator(s.end()));
    CHECK(names[0].s == "a string too long for the small buffer" && names[1].s == "b" && s[0].empty());
    std::vector<Wide> w(a, a + 5);
    CHECK(w[4].v == 5 && reinterpret_cast<unsigned long>(&w[1]) % 64 == 0);
    return failed;
}
