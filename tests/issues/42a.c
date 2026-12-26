// with: -D_GNU_SOURCE
#include <sys/prctl.h>
#include <sys/syscall.h>
#include <sysexits.h>
#include <unistd.h>
int main(void) { return PR_SET_PTRACER == 0x59616d61 && SYS_getcpu == 309 && EX_IOERR == 74 && EX_USAGE == 64 && sysconf(_SC_GETPW_R_SIZE_MAX) > 0 ? 0 : 1; }
