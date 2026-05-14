#!/usr/bin/env python3
# treefy.py — portable project tree generator
# Usage examples:
#   python treefy.py .
#   python treefy.py . ../another --max-depth 3 --exclude ".git" --exclude "node_modules" --dirs-only
#   python treefy.py . --format md --output PROJECT_TREE.md
#   python treefy.py . --format json --output tree.json
#
# Notes:
# - By default, common noisy folders are ignored: .git, .venv, node_modules, __pycache__, build, dist
# - Hidden files/dirs (dotfiles) are skipped unless you pass --include-hidden
# - Uses fnmatch-style patterns for --exclude; match against basenames.
# - Does not follow symlinks unless --follow-symlinks
#
# MIT License

from __future__ import annotations
import os
import sys
import argparse
import fnmatch
import json
from dataclasses import dataclass, field
from typing import List, Optional, Iterable, Dict, Any, Tuple

DEFAULT_IGNORES = {".git", ".hg", ".svn", ".venv", "venv", "node_modules", "__pycache__", "build", "dist", ".mypy_cache", ".pytest_cache", ".ruff_cache"}

@dataclass
class Node:
    name: str
    path: str
    is_dir: bool
    size: int = 0
    children: List["Node"] = field(default_factory=list)

def human_size(num: int) -> str:
    step = 1024.0
    for unit in ["B", "KB", "MB", "GB", "TB"]:
        if num < step:
            return f"{num:.0f}{unit}" if unit == "B" else f"{num:.1f}{unit}"
        num /= step
    return f"{num:.1f}PB"

def should_skip(name: str, is_hidden_allowed: bool, excludes: Iterable[str], include_git: bool) -> bool:
    base = name
    if not is_hidden_allowed and base.startswith("."):
        return True
    if not include_git and base == ".git":
        return True
    for pat in excludes:
        if fnmatch.fnmatch(base, pat):
            return True
    if base in DEFAULT_IGNORES and (base != ".git" or not include_git):
        return True
    return False

def build_tree(root: str, max_depth: Optional[int], excludes: Iterable[str], include_hidden: bool, include_files: bool, follow_symlinks: bool, sort_key: str) -> Node:
    root = os.path.abspath(root)
    def _node(path: str, depth: int) -> Node:
        try:
            st = os.stat(path, follow_symlinks=follow_symlinks)
        except Exception:
            st = None
        is_dir = os.path.isdir(path)
        n = Node(name=os.path.basename(path) or path, path=path, is_dir=is_dir, size=(st.st_size if st else 0))
        if is_dir and (max_depth is None or depth < max_depth):
            try:
                entries = os.listdir(path)
            except Exception:
                entries = []
            filtered: List[Tuple[str,bool]] = []
            for name in entries:
                full = os.path.join(path, name)
                isdir = os.path.isdir(full)
                if should_skip(name, include_hidden, excludes, include_git=False):
                    continue
                if not include_files and not isdir:
                    continue
                filtered.append((full,isdir))
            # sorting
            if sort_key == "size":
                def size_of(p):
                    try: return os.path.getsize(p)
                    except Exception: return 0
                filtered.sort(key=lambda t: (not t[1], size_of(t[0]), os.path.basename(t[0]).lower()))
            else:  # name
                filtered.sort(key=lambda t: (not t[1], os.path.basename(t[0]).lower()))
            # recurse
            for full,_ in filtered:
                # avoid following symlink dirs unless explicitly asked
                if os.path.islink(full) and not follow_symlinks and os.path.isdir(full):
                    # represent link as a file-like leaf
                    child = Node(name=os.path.basename(full) + " -> " + os.readlink(full), path=full, is_dir=False, size=0)
                    n.children.append(child)
                else:
                    n.children.append(_node(full, depth+1))
        return n
    return _node(root, 1)

def render_text(node: Node, show_size: bool) -> str:
    lines: List[str] = []
    def _render(n: Node, prefix: str, is_last: bool):
        label = n.name
        if show_size and not n.is_dir:
            label += f" ({human_size(n.size)})"
        connector = "└── " if is_last else "├── "
        lines.append(prefix + connector + label)
        if n.children:
            new_prefix = prefix + ("    " if is_last else "│   ")
            for i, c in enumerate(n.children):
                _render(c, new_prefix, i == len(n.children)-1)
    # header
    header = os.path.basename(node.path) or node.path
    lines.append(header)
    for i, c in enumerate(node.children):
        _render(c, "", i == len(node.children)-1)
    return "\n".join(lines)

def render_md(node: Node, show_size: bool) -> str:
    return f"```\n{render_text(node, show_size)}\n```"

def to_json(node: Node) -> Dict[str, Any]:
    return {
        "name": node.name,
        "path": node.path,
        "type": "dir" if node.is_dir else "file",
        "size": node.size,
        "children": [to_json(c) for c in node.children] if node.children else []
    }

def parse_args(argv: List[str]) -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Generate a project tree (like `tree`) with filters and formats.")
    p.add_argument("paths", nargs="*", default=["."], help="Root path(s) to index (default: current dir).")
    p.add_argument("--max-depth", type=int, default=None, help="Limit recursion depth.")
    p.add_argument("--exclude", action="append", default=[], help="Exclude by fnmatch pattern (repeatable).")
    p.add_argument("--include-hidden", action="store_true", help="Include dotfiles and dotdirs.")
    p.add_argument("--dirs-only", action="store_true", help="List only directories.")
    p.add_argument("--follow-symlinks", action="store_true", help="Follow symlinked directories.")
    p.add_argument("--size", action="store_true", help="Show file sizes.")
    p.add_argument("--sort", choices=["name","size"], default="name", help="Sort entries by name or size.")
    p.add_argument("--format", choices=["text","md","json"], default="text", help="Output format.")
    p.add_argument("--output", "-o", help="Write output to file instead of stdout.")
    return p.parse_args(argv)

def main(argv: List[str]) -> int:
    args = parse_args(argv)
    roots = []
    for pth in args.paths:
        if not os.path.exists(pth):
            print(f"[warn] path not found: {pth}", file=sys.stderr)
            continue
        roots.append(pth)
    if not roots:
        print("[error] no valid paths to render", file=sys.stderr)
        return 2

    rendered_chunks: List[str] = []
    json_roots: List[Dict[str, Any]] = []

    for idx, root in enumerate(roots):
        tree = build_tree(
            root=root,
            max_depth=args.max_depth,
            excludes=args.exclude,
            include_hidden=args.include_hidden,
            include_files=not args.dirs_only,
            follow_symlinks=args.follow_symlinks,
            sort_key=args.sort,
        )
        if args.format == "json":
            json_roots.append(to_json(tree))
        elif args.format == "md":
            header = f"### {os.path.abspath(root)}"
            rendered_chunks.append(header + "\n\n" + render_md(tree, args.size))
        else:
            if len(roots) > 1:
                rendered_chunks.append(f"# {os.path.abspath(root)}")
            rendered_chunks.append(render_text(tree, args.size))

    if args.format == "json":
        out = json.dumps(json_roots if len(json_roots) > 1 else json_roots[0], indent=2)
    else:
        out = "\n\n".join(rendered_chunks)

    if args.output:
        try:
            with open(args.output, "w", encoding="utf-8") as f:
                f.write(out)
            print(args.output)
        except Exception as e:
            print(f"[error] failed to write {args.output}: {e}", file=sys.stderr)
            return 1
    else:
        print(out)
    return 0

if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
