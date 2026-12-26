int pick(int) { return 1; }
namespace N { struct W { friend int pick(W) { return 5; } }; int a() { return pick(0); } int pick(double) { return 2; } int b() { return pick(0); } }
int main() { return N::a() != 1 || N::b() != 2; }
