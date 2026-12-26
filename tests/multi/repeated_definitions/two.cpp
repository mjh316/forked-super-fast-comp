// The decoys: outer names that must lose to p's own, which both files define with the same text.
enum Mode { off = 100 };
enum class Kind { a = 100 };
enum Fwd : int { fwd = 100 };
template <class T> struct Box { int v = 100; };
template <class T> int twice(T) { return 100; }
using Num = char[100];
using Rec = Box<char>;
constexpr int limit = 100;
extern int counter;
inline int level = 100;
template <class T> constexpr int width = 100;
template <class T> concept Small = false;
namespace r { struct Tool { int v = 1; }; template <class T> struct Kit { int v = 1; }; inline constexpr int bolt = 1; }
struct Tool { int v = 100; };
template <class T> struct Kit { int v = 100; };
constexpr int bolt = 100;
namespace p { using r::Tool; using r::Kit; using r::bolt; }
namespace p {
enum Mode { off = 1, on = 2 };
enum class Kind { a = 1, b = 2 };
enum Fwd : int;
enum Fwd : int { fwd = 1 };
template <class T> struct Box;
template <class T> struct Box { int v = 1; };
template <class T> int twice(T);
template <class T> int twice(T) { return 1; }
struct Pt { int x = 1; };
using Num = char[1];
using Rec = Pt;
typedef Pt Rec2;
constexpr int limit = 1;
extern int counter;
inline int level = 1;
template <class T> constexpr int width = 1;
template <class T> concept Small = sizeof(T) == 1;
inline namespace two {
int plain() {
    return off + int(Kind::a) + fwd + Box<int>{}.v + twice(1) + int(sizeof(Num)) + Rec{}.x + Rec2{}.x + limit + counter
        + level + width<int> + Small<char> + int(sizeof(Mode) + sizeof(Fwd)) / 8 + Tool{}.v + Kit<int>{}.v + bolt;
}
template <class T> int in_template() {
    return off + int(Kind::a) + fwd + Box<T>{}.v + twice(1) + int(sizeof(Num)) + Rec{}.x + Rec2{}.x + limit + counter
        + level + width<T> + Small<char> + int(sizeof(Mode) + sizeof(Fwd)) / 8 + Tool{}.v + Kit<int>{}.v + bolt;
}
}
}
int take(p::Mode m, p::Kind k, p::Fwd f, p::Rec r, p::Tool t);
int* address();
int one();
void bump();
int main() {
    if (one() != 34 || p::plain() != 17 || p::in_template<int>() != 17) return 1;
    if (take(p::on, p::Kind::b, p::fwd, {}, {}) != 7) return 2;
    bump();
    return p::counter == 2 && p::level == 2 && address() == &p::level && counter == 100 ? 0 : 3;
}
