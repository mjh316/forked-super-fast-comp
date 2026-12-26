namespace a { namespace d { class document; struct user { document* p; int go(document& x); }; class document : public user { public: int v = 3; int get() const { return v; } }; } int take(d::document& x); }
int a::take(a::d::document& x) { return x.get() + x.go(x); } int a::d::user::go(a::d::document& x) { return x.v; }
