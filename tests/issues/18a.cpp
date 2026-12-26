#include <memory>
#include <string>
namespace logs {
class logger { public: template <typename It> logger(std::string n, It b, It e) : name(n) { for (; b != e; ++b) ++c; } virtual ~logger() = default; std::string name; int c = 0; };
class async_logger final : public std::enable_shared_from_this<async_logger>, public logger { public:
  template <typename It> async_logger(std::string n, It b, It e, std::weak_ptr<int> tp, int p = 1) : logger(std::move(n), b, e), tp_(tp), p_(p) {}
  async_logger(std::string n, std::initializer_list<int> l, std::weak_ptr<int> tp, int p = 1);
  async_logger(std::string n, int s, std::weak_ptr<int> tp, int p = 1);
  std::weak_ptr<int> tp_; int p_; };
}
inline logs::async_logger::async_logger(std::string n, std::initializer_list<int> l, std::weak_ptr<int> tp, int p) : async_logger(std::move(n), l.begin(), l.end(), std::move(tp), p) {}
inline logs::async_logger::async_logger(std::string n, int s, std::weak_ptr<int> tp, int p) : async_logger(std::move(n), {s}, std::move(tp), p) {}
int main() { logs::async_logger a("x", {1, 2, 3}, {}); logs::async_logger b("y", 4, {}); return a.c == 3 && b.c == 1 ? 0 : 1; }
