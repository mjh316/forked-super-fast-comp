// with: -D_GNU_SOURCE -D_LARGEFILE64_SOURCE
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <sched.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/sendfile.h>
#include <sys/stat.h>
#include <sys/statfs.h>
#include <sys/syscall.h>
#include <sys/wait.h>
#include <unistd.h>
#include <fcntl.h>
_Static_assert(CLONE_VM == 0x100 && CLONE_VFORK == 0x4000 && CLONE_PIDFD == 0x1000 && _POSIX_PIPE_BUF == 512 && CLD_EXITED == 1 && CLD_KILLED == 2 && WNOWAIT == 0x1000000 && WEXITED == 4, "");
#ifdef __x86_64__
_Static_assert(SYS_waitid == 247 && __NR_waitid == 247 && __NR_clone == 56 && __NR_futex == 202, "");
#endif
int main(void) { char n[] = "/tmp/ftl51XXXXXX", m[40], m2[40]; sprintf(m, "/tmp/ftl51b.%d", (int)getpid()); sprintf(m2, "/tmp/ftl51c.%d", (int)getpid()); int a = mkstemp(n); if (a < 0 || write(a, "hello", 5) != 5) return 1; struct stat64 s; if (fstat64(a, &s) || s.st_size != 5 || lstat64(n, &s) || stat64(n, &s)) return 2; int b = open64(m, O_RDWR | O_CREAT | O_TRUNC, 0600); off_t o = 0; if (sendfile(b, a, &o, 5) != 5) return 3; if (lseek64(b, 0, SEEK_END) != 5 || ftruncate64(b, 3) || truncate64(m, 2)) return 4; loff_t x = 0, y = 0; if (copy_file_range(a, &x, b, &y, 5, 0) < 0) return 5; int d = dup3(a, 50, O_CLOEXEC); if (d != 50) return 6; void* p = mmap64(0, 5, PROT_READ, MAP_PRIVATE, a, 0); if (p == MAP_FAILED || memcmp(p, "hello", 5)) return 7; if (renameat(AT_FDCWD, m, AT_FDCWD, m2) || renameat2(AT_FDCWD, m2, AT_FDCWD, m, 0)) return 8; struct statfs64 f; if (statfs64("/", &f)) return 9; DIR* q = opendir("/"); struct dirent64* e = readdir64(q); if (!e) return 10; closedir(q); pid_t c = fork(); if (!c) _exit(7); siginfo_t i; idtype_t t = P_PID; if (waitid(t, c, &i, WEXITED) || i.si_status != 7 || i.si_code != CLD_EXITED) return 11; unlink(n); unlink(m); errno = 0; return sysconf(_SC_SYMLOOP_MAX) == -1 && errno; }
