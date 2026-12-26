template <class T, class U = char> struct Dd { U u = 0; }; int a() { return sizeof(Dd<int>); }
