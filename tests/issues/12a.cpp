#include <string>
#include <variant>
#include <vector>
#include <cstdlib>
int live = 0; long bytes = 0;
void* operator new(std::size_t n) { ++bytes; return std::malloc(n); } void operator delete(void* p) noexcept { if (p) --bytes, std::free(p); } void operator delete(void* p, std::size_t) noexcept { operator delete(p); }
struct E { E() { ++live; } E(const E&) { ++live; } ~E() { --live; } };
std::vector<E> make(const std::variant<int, double>& v) { return std::visit([](auto) { return std::vector<E>{E{}}; }, v); }
int main() { std::variant<int, double> v = 1, u = 2.0; std::visit([](auto) { return std::vector<E>{E{}}; }, v); if (live) return 1; long b = bytes; auto n = std::visit([](auto) { return std::string(4096, 'x'); }, v).size(); if (n != 4096 || bytes != b) return 2;
 { auto g = make(v); if (live != 1 || g.size() != 1) return 3; } if (live) return 4; { auto g = std::visit([](auto, auto) { return std::vector<E>{E{}}; }, v, u); if (live != 1) return 5; } if (live) return 6; { std::string s = std::visit([](auto) { return std::string(100, 'y'); }, v); if (s.size() != 100) return 7; } return bytes != b ? 8 : 0; }
