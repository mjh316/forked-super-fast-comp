namespace lib { struct S { using T = char; enum Type { V }; struct In { using Q = short; }; }; }
namespace S { using T = int; unsigned long sz() { return sizeof(lib::S::T); } lib::S::Type f() { return lib::S::V; } ::lib::S::Type g() { return ::lib::S::V; } lib::S::T h = 1; struct In { using Q = long; }; unsigned long q() { return sizeof(lib::S::In::Q); } }
int main() { return S::sz() != 1 || S::f() || S::g() || S::q() != 2; }
