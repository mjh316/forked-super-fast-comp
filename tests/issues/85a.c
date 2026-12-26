__attribute__((used)) void sys_ops(unsigned long x, void* p) {
    __asm__ volatile("cli");
    __asm__ volatile("sti");
    __asm__ volatile("ltr %0" :: "r"(x));
    __asm__ volatile("lgdt (%0)" :: "r"(p) : "memory");
    __asm__ volatile("lidt (%0)" :: "r"(p) : "memory");
    __asm__ volatile("invlpg (%0)" :: "r"(p) : "memory");
    __asm__ volatile("swapgs");
    __asm__ volatile("lmsw %0" :: "r"(x));
}
int main(void) { return 0; }
