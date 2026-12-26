// error: deleted copy constructor
#include <vector>
struct Pin { Pin(int) {} Pin(const Pin&) = delete; ~Pin() {} };
int main() { std::vector<Pin> v; v.reserve(4); }
