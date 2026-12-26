// with: -D_GNU_SOURCE
#include <errno.h>
#include <poll.h>
#include <sys/prctl.h>
#include <sys/syscall.h>
#include <sys/wait.h>
#include <unistd.h>
#ifndef EDQUOT
#error EDQUOT
#endif
#ifndef POLLRDHUP
#define POLLRDHUP nope1
#endif
_Static_assert(EDQUOT == 122, ""); _Static_assert(PR_SET_CHILD_SUBREAPER == 36, ""); _Static_assert(SYS_pidfd_send_signal == 424, ""); _Static_assert(P_PID == 1 && P_ALL == 0 && P_PGID == 2, ""); _Static_assert(POLLRDHUP == 0x2000, "");
int main(void) { return sysconf(_SC_GETPW_R_SIZE_MAX) < 0; }
