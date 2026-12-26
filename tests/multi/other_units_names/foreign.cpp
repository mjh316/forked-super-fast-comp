#include "foreign.h"
#include "shared.h"
extern int counter;
int foreign() { return p::S{}.x + p::K + p::g() + p::c + shared(1) + counter; }
