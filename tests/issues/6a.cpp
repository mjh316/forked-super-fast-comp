#include <filesystem>
#include <string_view>
int main(int argc, char**) { constexpr std::string_view fb = "build"; std::filesystem::path out = argc > 1 ? std::filesystem::path("dir") : fb; auto q = argc > 1 ? fb : std::filesystem::path("x"); return out == "build" && q == "x" ? 0 : 1; }
