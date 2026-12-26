template <class T> requires (sizeof(T) > 4) struct Rq { int v = 1; }; int a() { return Rq<long>().v; }
