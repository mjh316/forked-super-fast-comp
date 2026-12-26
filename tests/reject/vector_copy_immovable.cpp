// error: deleted copy constructor
#include <vector>
struct Pin { Pin(int) {} Pin(const Pin&) = delete; ~Pin() {} };
int main() { int a[1] = {1}; std::vector<Pin> v(a, a + 1); auto w = v; }
