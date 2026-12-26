// with: -D_GNU_SOURCE
#include <sys/prctl.h>
#include <sys/syscall.h>
int main(void) { return PR_SET_PTRACER == 0x59616d61 && SYS_getcpu == 309 ? 0 : 1; }
