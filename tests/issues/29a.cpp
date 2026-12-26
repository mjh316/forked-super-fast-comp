#include <span>
#include <vector>
std::span<const int* const> view_of(const std::vector<int*>& p) { return p; }
int main() { int x = 0, y = 0; std::vector<int*> p{&x, &y}; int* arr[2] = {&x, &y}; std::span<int* const> m(arr); std::span<const int* const> v(m); std::span<const int* const> w(p.data(), 2); return view_of(p).size() + v.size() + w.size() == 6 ? 0 : 1; }
