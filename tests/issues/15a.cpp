struct Parser { struct Node {}; };
int main() { Parser::Node n1, n2; Parser::Node* ptrs[2] = {&n1, &n2}; int c = 0; for (Parser::Node*& p : ptrs) { if (p) ++c; } for (Parser::Node* const& p : ptrs) if (p) ++c; return c == 4 ? 0 : 1; }
