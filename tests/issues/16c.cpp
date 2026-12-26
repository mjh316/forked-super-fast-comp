// std: c++17
// with: -funsigned-char
#ifdef __cpp_lib_char8_t
#error lib
#endif
int main() { auto c = u8'\x7f'; return u8'a' != 'a' || sizeof(c) != 1 || !__is_same(decltype(c), char); }
