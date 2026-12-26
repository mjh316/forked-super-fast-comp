// This file does not include foreign.h, so every name below is q's (issue 8), whatever the order of the files.
#include "shared.h"
int counter = 7;
int foreign();
namespace p {
namespace q {
struct S { int x = 0; };
enum E2 { K = 0 };
inline constexpr int g() { return 0; }
inline int h(long) { return 0; }
template <class T> struct V { int x = 0; };
inline constexpr int c = 0;
using A = char[2];
}
using namespace q;
namespace {
int plain() { return S{}.x + V<int>{}.x + K + g() + h(1) + c + int(sizeof(A)) - 2; }
template <class T> int in_function() { return S{}.x + V<T>{}.x + K + g() + h(1) + c + int(sizeof(A)) - 2; }
template <class T> struct InClass : S {
    static constexpr int k = c + K + g();
    V<T> v;
    int f() { return S{}.x + v.x + h(1) + k + int(sizeof(A)) - 2; }
};
}
int run() { return plain() | in_function<int>() | InClass<int>{}.f() | InClass<int>{}.x; }
}
int main() {
    if (p::run()) return 1;
    return foreign() == 1 + 1 + 1 + 1 + 42 + 7 && shared(2) == 43 ? 0 : 2;
}
