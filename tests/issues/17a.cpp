struct Handle { operator int*() const { return nullptr; } };
int select(int*) { return 0; }
int select(const int*) { return 1; }
int main() { return select(Handle{}); }
