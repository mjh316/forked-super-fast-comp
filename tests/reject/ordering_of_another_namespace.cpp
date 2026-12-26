// error: strong_ordering
#include <compare>
namespace Empty {} bool b = Empty::strong_ordering::less < 0; int main() { return !b; }
