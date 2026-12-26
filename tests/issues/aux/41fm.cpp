namespace n { struct err { int c; err(int x) : c(x) {} }; template <class T> struct rb { T v; T& value(); int code() const; }; template <class T> T& rb<T>::value() { if (code() > 5) throw err(code()); return v; } template <class T> int rb<T>::code() const { return err{1}.c; } }
int u(); int main() { n::rb<long> r{4}; return u() + r.value() - 7; }
