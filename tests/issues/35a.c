enum Item { ItemA }; typedef int Item; typedef int Tag; enum Tag { TagA = 3 }; typedef struct Z { int q; } Y; enum Y { yy }; enum W { ww }; typedef enum W W;
int main(void) { enum Item e = ItemA; Item x = 42; enum Tag t = TagA; Tag y = 7; W w = ww; return e == ItemA && x == 42 && t == 3 && y == 7 && w == 0 ? 0 : 1; }
