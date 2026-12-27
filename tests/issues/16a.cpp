// std: c++17
int f(const char*) { return 0; }
int main() { const char* s = u8"abc"; const char t[] = u8"x"; auto c = u8'a'; static_assert(sizeof(c) == 1); return s[0] == 'a' && t[0] == 'x' ? f(u8"q") : 1; }
