// std: c++17
struct Tag {}; struct TwoTags { Tag first; Tag second; }; struct TagInt { Tag first; int second; }; int pick(const TwoTags&) { return 0; } int pick(const TagInt&) { return 1; }
struct A { int a; Tag b; }; struct B { Tag a; Tag b; int c; }; int q(A) { return 1; } int q(B) { return 0; }
int main() { return pick({Tag{}, Tag{}}) + (pick({Tag{}, 1}) - 1) + q({Tag{}, Tag{}, 3}) + (q({1, Tag{}}) - 1); }
