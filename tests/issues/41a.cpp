// with: aux/41i.cpp
#include "aux/41.h"
namespace { struct concrete : sj::impl { sj::error_code parse(const unsigned char*, unsigned long, sj::document& doc, sj::mode m) noexcept override { doc.value = 41 + m; return sj::error_code::ok; } }; }
int main() { concrete c; sj::document d{0}; return sj::run_parse(c, d) == sj::error_code::ok && d.value == 42 ? 0 : 1; }
