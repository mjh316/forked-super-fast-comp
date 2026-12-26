namespace dom { class element; class array { public: int n = 1; element at() const; }; }
template <typename T> struct res; 
template <typename T> struct res { T v; res(T&& x) : v(x) {} };
template <> struct res<dom::element>;
namespace dom { class element { public: element() {} element(int x) : i(x) {} int i = 0; res<element> root() const; friend class array; friend struct res<element>; }; inline element array::at() const { return element(4); } }
template <> struct res<dom::element> { dom::element v; int e = 0; res(dom::element&& x) : v(x) {} res(const dom::element& x) : v(x) {} };
namespace dom { inline res<element> element::root() const { return element(i + 1); } res<element> parse(); }
dom::array ga; namespace dom { res<element> parse() { return ga.at().root(); } }
