#include <filesystem>
#include <cassert>
#include <iterator>
#include <fstream>
#include <vector>
#include <string>
#include <unistd.h>
namespace fs = std::filesystem;
int main() { fs::path p("/a/b//c/d.txt"); std::vector<std::string> v, w; for (auto it = p.begin(); it != p.end(); it++) v.push_back(it->native()); for (auto& e : p) w.push_back(e.native()); assert(v == w && v.size() == 5 && v[4] == "d.txt" && v[0] == "/");
 auto e = p.end(); assert(*--e == "d.txt"); assert(*e-- == "d.txt"); assert(*e == "c"); auto c = p.begin(); auto k = c++; assert(*k == "/" && *c == "a"); k = c; ++k; assert(*c == "a" && *k == "b"); assert(std::distance(p.begin(), p.end()) == 5);
 fs::path q; assert(q.begin() == q.end()); fs::path r("///"); assert(std::distance(r.begin(), r.end()) == 1);
 auto d = fs::temp_directory_path() / ("ftl69t" + std::to_string(getpid())); fs::remove_all(d); fs::create_directory(d); assert(fs::is_empty(d)); { std::ofstream(d / "x"); } assert(!fs::is_empty(d) && fs::is_empty(d / "x")); { std::ofstream(d / "x") << "1"; } assert(!fs::is_empty(d / "x")); std::error_code ec; assert(!fs::is_empty(d / "nope", ec) && ec); bool th = false; try { fs::is_empty(d / "nope"); } catch (fs::filesystem_error&) { th = true; } assert(th); fs::remove_all(d); return 0; }
