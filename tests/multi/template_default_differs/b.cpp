#include "Dd.h"
int a(); int main() { return a() - 1 + sizeof(Dd<int>) - 8; }
