#!/usr/bin/env python3
"""Renames FTLC to this fork's name in a checkout: python3 rename.py [checkout].

sync.sh runs it on each new version of upstream before merging it, so the new name is never a merge conflict. It can
also run on a branch made before the rename: text that is renamed already stays as it is.
An upstream change can bring wording or a hard-coded length that no rule here knows: the script lists each mention it
leaves alone on purpose, and warns about lengths it cannot place. Add a rule here rather than editing the text.
"""
import re, subprocess, sys, textwrap
from pathlib import Path

NAME = "forked-super-fast-comp"
REPO = "https://github.com/mjh316/" + NAME
LOW, UP = NAME.replace("-", "_"), NAME.replace("-", "_").upper()

# Left alone: the license and its notices, and which code is whose.
SKIP = {"LICENSE", "docs/apache-2.0.txt", "src/rt/runtime/math.c", "src/rt/runtime/math_exp_log.c",
        "src/rt/runtime/math_float.c", "src/rt/runtime/math_trig2.c"}
# Text that keeps the old name. Languages and formats: programs, plugins and object files are written against these.
KEEP = [r"__FTLC__", r"__FTLC_LOAD__", r"__has_ftlc_plugin", r"define FTLC_PLUGIN\(\.\.\.\)", r"rysana-os/ftlc",
        r"\.ftlc\.tu", r'"ftlc\.tu"', r"FTLCUNIT", r"ftlc-unit 1", r"FTLC-[MRP]1",
        r'field\("ftlc [^"]*"\)',  # hash salts
        # truthful credit
        r"FTLC and its logo", r"FTLC by (?:\[)?Rysana", r"FTLC's trademark", r"[Uu]pstream FTLC",
        r"https://ftlc\.sh"]  # Rysana's installer: it installs FTLC, so point such a line at this fork's releases by hand

s = 18  # how much longer the new name is than "ftlc"
assert len(NAME) == len("ftlc") + s
FIRST = {  # exact text, before the general rules; a rule whose text is gone does nothing
    "src/rt/runtime/core.c": [('"ftlc runtime: out of memory\\n", 28', f'"{NAME} runtime: out of memory\\n", {28 + s}')],
    "src/rt/runtime/cstring.c": [
        ('"ftlc runtime: coroutine suspend point outside its coroutine\\n", 60', f'"{NAME} runtime: coroutine suspend point outside its coroutine\\n", {60 + s}'),
        ('"ftlc runtime: coroutine frame size not computed\\n", 48', f'"{NAME} runtime: coroutine frame size not computed\\n", {48 + s}')],
    # L_tmpnam is 20: the prefix must stay this short
    "src/rt/runtime/posix.c": [('"/tmp/ftlc"', '"/tmp/file"')],
    "src/rt/os/macos.c": [
        ('memcpy(buf, "/tmp/ftlc-shm.", 14);\n  memcpy(buf + 14,', f'memcpy(buf, "/tmp/{NAME}-shm.", {14 + s});\n  memcpy(buf + {14 + s},')],
    "src/rt/os/windows.c": [('"FTLC", 5)', f'"{NAME}", {5 + s})')],
    "src/support/diag_options.cpp": [("[a, ftlc]", "[a, own]"), ("return ftlc;", "return own;")],
    "src/driver/upgrade.cpp": [
        ('site = "https://rysana.com/ftlc/";', f'site = "{REPO}/releases/";'),
        ('String(site) + "latest.txt"', 'String(site) + "latest/download/latest.txt"'),
        ('String(site) + "releases/" + version', 'String(site) + "download/" + version'),
        # GitHub answers a release's files with a redirect
        ('inline int fetch(const String& url, const String& file, usize max, const char*& tool, bool redirects = false) {',
         'inline int fetch(const String& url, const String& file, usize max, const char*& tool) {'),
        ('redirects ? "--max-redirect=5" : "--max-redirect=0"', '"--max-redirect=5"'),
        ("usize{256} << 20, tool, true)", "usize{256} << 20, tool)"),
        ('reinstall = "  curl -fsSL https://ftlc.sh | bash"', f'reinstall = "  {REPO}/blob/master/docs/install.md"'),
        ("reinstall with\\n%s", "reinstall it:\\n%s"), ("reinstall without sudo:\\n%s", "reinstall it without sudo:\\n%s")],
    "src/front/preprocess.cpp": [
        ('int_macro("__STDC_EMBED_EMPTY__", 2);\n        int_macro("__FTLC__", 1);',
         f'int_macro("__STDC_EMBED_EMPTY__", 2);\n        int_macro("__{UP}__", 1);\n        int_macro("__FTLC__", 1);'),
        ('names[] = {"__FTLC__", ', f'names[] = {{"__{UP}__", "__FTLC__", ')],
    "src/plugin/plugin.h": [
        ("#define FTLC_PLUGIN(...) FTLC_PLUGIN_AT(__COUNTER__, __VA_ARGS__)\n",
         f"#define {UP}_PLUGIN(...) {UP}_PLUGIN_AT(__COUNTER__, __VA_ARGS__)\n"
         f"#define FTLC_PLUGIN(...) {UP}_PLUGIN(__VA_ARGS__)\n")],
    "src/driver/main.cpp": [  # help columns wide enough for the longer names
        ("String(a.size() < 30 ? 30 - a.size() : 2, ' ')", "String(a.size() < name.size() + 26 ? name.size() + 26 - a.size() : 2, ' ')"),
        ("String(flag.size() < 22 ? 22 - flag.size() : 1, ' ')", "String(flag.size() < column ? column - flag.size() : 1, ' ')"),
        ("    String out;\n    for (usize at = 0, e; at < text.size(); at = e + 1) {\n        e = min(text.find('\\n', at), text.size());\n        StringView line",
         "    usize column = 22;\n    for (StringView l : Ftl::split(text, '\\n'))\n"
         f"        if (l.starts_with(\"{UP}_\")) column = max(column, min(l.find('\\t'), l.size()) + 2);\n"
         "    String out;\n    for (usize at = 0, e; at < text.size(); at = e + 1) {\n        e = min(text.find('\\n', at), text.size());\n        StringView line")],
    ".github/workflows/release.yml": [
        ("Install: \\`curl -fsSL https://ftlc.sh | bash\\`. News: https://rysana.com/ftlc/news.",
         f"Install: {REPO}/blob/master/docs/install.md. Based on FTLC by Rysana, Inc.")],
}
URLS = [("https://rysana.com/ftlc/issues", REPO + "/issues"), ("https://rysana.com/ftlc/news", REPO + "/releases"),
        ("https://rysana.com/ftlc", REPO),
        ("rysana.com/ftlc/issues", "GitHub issues"), ("rysana.com/ftlc/news", "GitHub releases")]
VARS = [(r"\$ftlc\b", "$comp"), (r"(?m)^(\s*)ftlc=", r"\1comp="), (r"\) ftlc=\$PWD", ") comp=$PWD"),
        (r"\bcase \$ftlc\b", "case $comp"), (r"localStorage\.ftlc", "localStorage." + LOW),
        (r"\{FTLC:-", "{%s:-" % UP), (r"FTLC=", UP + "="), (r"\bset FTLC\b", "set " + UP), (r"Set `FTLC`", f"Set `{UP}`"),
        (r"FTLC names the", UP + " names the")]
WORDS = [(r"FTLC_", UP + "_"), (r"ftlc_", LOW + "_"), (r"~/\.ftlc", "~/." + NAME), (r"(?i)ftlc", NAME)]


def convert(path, text):
    for old, new in FIRST.get(path, []):
        if not (old in new and new in text): text = text.replace(old, new)
    held = []
    def hold(m):
        held.append(m[0])
        return f"\x01{len(held) - 1}\x02"
    text = re.sub("|".join(KEEP), hold, text)
    for old, new in URLS: text = text.replace(old, new)
    for rules in (VARS, WORDS):
        for old, new in rules: text = re.sub(old, new, text)
    text = re.sub(r"\b([Aa])n(\s+`?)" + NAME, r"\1\2" + NAME, text)
    if path == "src/plugin/plugin.h": text = re.sub(r"  +\\\n", r" \\\n", text)
    return re.sub(r"\x01(\d+)\x02", lambda m: held[int(m[1])], text)


def reflow(text):  # wraps again the prose of a .md file that the longer name pushed past 120 columns
    out, block, code = [], [], False
    def flush():
        if any(len(l) > 120 for l in block) and not block[0].lstrip().startswith(("|", "#", "<")):
            lead = re.match(r"\s*(?:[-*] |\d+\. )?", block[0])[0]
            body = " ".join([block[0][len(lead):]] + [l.strip() for l in block[1:]])
            held = re.sub(r"`[^`]*`|\[[^]]*\]\([^)]*\)", lambda m: m[0].replace(" ", "\x03"), body)
            out.extend(l.replace("\x03", " ") for l in textwrap.wrap(held, 116, initial_indent=lead,
                       subsequent_indent=" " * len(lead), break_long_words=False, break_on_hyphens=False))
        else: out.extend(block)
        block.clear()
    for line in text.split("\n"):
        fence = line.lstrip().startswith("```")
        if fence or code or not line.strip() or line.startswith("    "):
            flush(); out.append(line); code ^= fence
        else:
            if re.match(r"\s*(?:[-*] |\d+\. |\||#)", line): flush()
            block.append(line)
    flush()
    return "\n".join(out)


def main():
    top = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    files = subprocess.run(["git", "ls-files", "-z"], cwd=top, capture_output=True, check=True, text=True).stdout
    changed = 0
    for path in filter(None, files.split("\0")):
        file = top / path
        if path in SKIP or path.startswith("tools/upstream/") or path == "docs/upstream.md" or file.is_symlink() or not file.is_file(): continue
        try: text = file.read_bytes().decode()
        except UnicodeDecodeError: continue
        # these two name both compilers in prose: once they have the new name, change them by hand
        by_hand = path in ("readme.md", "docs/changes.md") and NAME in text
        new = text if by_hand else convert(path, text)
        if new != text and path.endswith(".md"): new = reflow(new)
        if new != text: file.write_bytes(new.encode()); changed += 1
        for n, line in enumerate(new.split("\n"), 1):
            if re.search(r"ftlc", line, re.I): print(f"kept    {path}:{n}: {line.strip()[:110]}")
            # a literal with the name, then a number: a length that may count the old name
            m = re.search(r'"((?:[^"\\]|\\.)*' + NAME + r'(?:[^"\\]|\\.)*)", (\d+)\)', line)
            if m and len(m[1].encode().decode("unicode_escape")) not in (int(m[2]), int(m[2]) - 1):
                print(f"LENGTH  {path}:{n}: {line.strip()[:110]}")
    print(f"{changed} files changed")


main()
