#include <elf.h>
int main(void) { return sizeof(Elf32_Ehdr) == 52 && sizeof(Elf32_Phdr) == 32 && sizeof(Elf32_Shdr) == 40 && sizeof(Elf32_Sym) == 16 && sizeof(Elf32_Rel) == 8 && sizeof(Elf32_Rela) == 12 && sizeof(Elf32_Dyn) == 8 && ELF32_R_SYM(0x501) == 5 && ELF32_R_TYPE(0x501) == 1 ? 0 : 1; }
