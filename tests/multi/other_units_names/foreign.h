#pragma once
namespace p {
struct S { int x = 1; };
enum E { K = 1 };
inline int g() { return 1; }
inline int h(int) { return 1; }
template <class T> struct V { int x = 1; };
inline constexpr int c = 1;
using A = char[1];
}
