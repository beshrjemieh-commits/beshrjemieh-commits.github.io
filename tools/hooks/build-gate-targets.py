#!/usr/bin/env python3
"""Print the WRITE targets of a shell command (one per line), for build-gate.sh bash mode.
Targets: the word after > or >> (not /dev/null, not &N), args of tee, the last arg of
cp/mv/install/rsync, and the file args of sed -i. Reads are never listed.
Known holes (accepted, No Rules 2026-12-01): `cd projects/x/app && echo > a.js`,
python/node writing files, writes to other repos.
Usage: build-gate-targets.py "<command>"
"""
import re, shlex, sys

cmd = sys.argv[1] if len(sys.argv) > 1 else ""
# Drop heredoc bodies: their text is data, not commands.
lines, out, skip = cmd.split("\n"), [], None
for ln in lines:
    if skip is not None:
        if ln.strip() == skip:
            skip = None
        continue
    m = re.search(r"<<-?\s*['\"]?(\w+)['\"]?", ln)
    out.append(ln)
    if m:
        skip = m.group(1)
cmd = "\n".join(out)

targets = []
for seg in re.split(r"\|\||&&|[|;\n]", cmd):
    # redirections: N>file, >>file ; ignore >&N and /dev/null
    for m in re.finditer(r"(?<![<>&])\d*>>?(?!&)\s*([^\s;&|<>()]+)", seg):
        t = m.group(1).strip("'\"")
        if t and t != "/dev/null":
            targets.append(t)
    try:
        w = shlex.split(re.sub(r"\d*>>?&?\s*[^\s;&|<>()]*", " ", seg), posix=True)
    except ValueError:
        w = seg.split()
    if not w:
        continue
    words = [x for x in w if not re.match(r"^\w+=", x)] or w
    head = words[0].split("/")[-1]
    if head in ("sudo", "env", "command") and len(words) > 1:
        words = words[1:]
        head = words[0].split("/")[-1]
    args = [a for a in words[1:] if not a.startswith("-")]
    if head == "tee":
        targets += args
    elif head in ("cp", "mv", "install", "rsync") and args:
        targets.append(args[-1])
    elif head == "sed" and any(a.startswith("-i") or a == "--in-place" for a in words[1:]):
        targets += args[1:]  # first non-flag arg is the script
print("\n".join(t for t in targets if t))
