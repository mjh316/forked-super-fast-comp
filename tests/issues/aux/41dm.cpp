#include "41d.h"
dom::array h; dom::element f() { return h.at(); }
int main() { return dom::parse().v.i + h.at().root().v.i - 10 + f().i - 4; }
