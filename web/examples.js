const examples = [
  { name: 'Word count (C++23)', lang: 'cpp', stdin: 'the quick brown fox jumps over the lazy dog the end', code: String.raw`#include <algorithm>
#include <iostream>
#include <map>
#include <print>
#include <ranges>
#include <string>
#include <vector>

int main() {
    std::map<std::string, int> count;
    for (std::string w; std::cin >> w;) ++count[w];

    std::vector<std::pair<std::string, int>> words(count.begin(), count.end());
    std::ranges::stable_sort(words, std::greater{}, [](auto& p) { return p.second; });

    for (auto& [word, n] : words | std::views::take(5))
        std::println("{:<8} {}", word, std::string(n, '#'));
}
` },
  { name: 'Mandelbrot (C23)', lang: 'c', code: String.raw`#include <stdio.h>

int main(void) {
    for (double y = -1.2; y <= 1.2; y += 0.1) {
        for (double x = -2.1; x <= 0.7; x += 0.045) {
            double a = 0, b = 0;
            int n = 0;
            while (n < 80 && a * a + b * b < 4) {
                double t = a * a - b * b + x;
                b = 2 * a * b + y, a = t, n++;
            }
            putchar(" .:-=+*%@#"[n * 9 / 80]);
        }
        putchar('\n');
    }
}
` },
  { name: 'Exceptions and coroutines', lang: 'cpp', code: String.raw`#include <generator>
#include <print>
#include <stdexcept>

std::generator<int> squares(int limit) {
    for (int i = 1;; ++i) {
        if (i * i > limit) throw std::out_of_range("past the limit");
        co_yield i * i;
    }
}

int main() {
    try {
        for (int s : squares(50)) std::println("{}", s);
    } catch (const std::exception& e) {
        std::println("caught: {}", e.what());
    }
}
` },
  { name: 'A compile error', lang: 'cpp', code: String.raw`#include <string>
#include <vector>

int main() {
    std::vector<std::string> names{"Ada", "Grace"};
    int first = names[0];
    names.push(42);
    return frist;
}
` },
];
