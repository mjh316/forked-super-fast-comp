#pragma once
#ifndef SC
#define SC 1
#endif
struct Shape { int side; int area() const { return side * side * SC; } };
