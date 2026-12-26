#include <memory>
#include <optional>
#include <variant>
#include <vector>
namespace boost { template <class T> T* addressof(T& v) noexcept { return std::addressof(v); } struct Node { int id; Node(int i) : id(i) {} Node(const Node& o) : id(o.id) {} Node& operator=(const Node& o) { id = o.id; return *this; } }; }
int main() { std::optional<boost::Node> o; boost::Node n{1}; o = n; std::optional<boost::Node> p; p = o; p = std::optional<boost::Node>(n); std::vector<boost::Node> v; v.push_back(n); v.insert(v.begin(), n); std::variant<int, boost::Node> x; x = n; auto s = std::make_shared<boost::Node>(3); return o && o->id == 1 && p->id == 1 ? 0 : 1; }
