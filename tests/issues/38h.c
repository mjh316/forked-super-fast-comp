#include <malloc.h>
#include <sysexits.h>
int main(void) { struct mallinfo2 m = mallinfo2(); return EX_IOERR != 74 || EX_USAGE != 64 || (long)m.uordblks < 0; }
