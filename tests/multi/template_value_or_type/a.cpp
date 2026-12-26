template <int T> struct Box { static constexpr int k = 1; int v = 1; }; int a() { return Box<3>().v; }
