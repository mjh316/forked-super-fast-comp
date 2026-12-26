#pragma once
inline constexpr int base = 40;
enum Color { red = 1 };
using Num = long;
template <class T> struct Wrap { T v; };
template <class T> int shared(T t) { return Wrap<Num>{base + red}.v + t; }
