volatile double g;
__attribute__((noinline)) double add(double a, double b) { return a + b; }
int main(void) {
    g = add(1.5, 2.5);
    return g == 4.0 ? 0 : 1;
}
