volatile int marker __attribute__((section(".iron_ext"), used)) = 0x12345678;
int main(void) { return marker == 0x12345678 ? 0 : 1; }
