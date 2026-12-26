__attribute__((noinline, used, section(".iron_tramp")))
void iron_tramp(void) { __asm__ volatile("nop"); }
int main(void) { iron_tramp(); return 0; }
