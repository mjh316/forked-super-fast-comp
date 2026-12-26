// with: -D_GNU_SOURCE
#include <sys/prctl.h>
#include <sys/syscall.h>
#include <sysexits.h>
#include <unistd.h>
#ifdef __x86_64__
_Static_assert(SYS_getcpu == 309, "");
#endif
int main(void) { return PR_SET_PTRACER == 0x59616d61 && SYS_getcpu == __NR_getcpu && EX_IOERR == 74 && EX_USAGE == 64 && sysconf(_SC_GETPW_R_SIZE_MAX) > 0 ? 0 : 1; }
