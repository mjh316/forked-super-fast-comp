# Keep up with upstream FTLC

This fork follows [rysana-os/ftlc](https://github.com/rysana-os/ftlc), which publishes one commit per version. To bring
its newest version in:

```sh
git checkout -b upstream-update               # from the branch that holds this fork's work
tools/upstream/sync.sh                        # or sync.sh <commit>, to go one version at a time
```

The script fetches upstream, renames that version with `tools/upstream/rename.py`, and merges the renamed copy. So
our name is never a conflict: what conflicts is only code that both sides changed. It pushes nothing.

Then:

1. Resolve the conflicts. Where upstream fixed the same bug, take its version, remove ours (also the parts that did
   not conflict) and keep our test. Where it chose otherwise on purpose, change the test.
2. Read the lines the script lists at the end: links to Rysana's site and installer, and new mentions of the name.
3. Build and test, with any earlier build of this compiler or of FTLC as `<seed>`:

   ```sh
   tests/bootstrap.sh <seed>
   tests/run.sh build/forked-super-fast-comp
   tests/driver.sh build/forked-super-fast-comp
   COMPILER=$PWD/build/stage2 web/build.sh    # the browser build
   tools/checksums.sh                         # last: writes checksums.txt
   ```

   When upstream releases a new target, its line in `checksums.txt` has to be added by hand.
4. Open a pull request and merge it with a merge commit. **Do not squash or rebase it**: the next update finds where
   this one stopped in the history, and without that every old conflict comes back.

## How the history is laid out

```
upstream      0.4.23 ───────── 0.4.27 ───────── next
                 │                │               │
renamed copy     R1 ───────────── R2 ──────────── R3      each: that version, run through rename.py
                 │                │               │
this fork     ───●──── ours ──────●──── ours ─────●───
```

Each `R` commit has its upstream version and the `R` before it as parents, and an `Upstream-Commit:` line, which is how
the script finds the last one. `src/version.h` and `checksums.txt` are this fork's own: the copies leave them alone.

## Keep our changes easy to carry

- One fix per commit, with its test, and as few lines as it takes in upstream's files. New features go in files of
  their own, like `web/`.
- Do not reformat, move or rename upstream's code. A change of name is a rule in `rename.py`.
- A fix that upstream accepts is one less to carry.
- Programs, plugins and object files stay compatible because `__FTLC__`, `__has_ftlc_plugin`, `FTLC_PLUGIN` and the
  file formats keep their names.
