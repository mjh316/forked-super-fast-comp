struct Holder { union { double d; char c[4]; } slot alignas(16); int x alignas(8); char e alignas(double), f; }; static_assert(alignof(Holder) == 16);
int main() { Holder h; h.x = 1; return (char*)&h.f - (char*)&h.e - 1; }
