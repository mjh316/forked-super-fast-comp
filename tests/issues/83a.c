extern void iron_tramp(void);
__asm__(".section .iron_tramp,\"ax\"\n"
        ".globl iron_tramp\n"
        "iron_tramp:\n"
        "ret\n"
        ".section .text\n");
int main(void) { iron_tramp(); return 0; }
