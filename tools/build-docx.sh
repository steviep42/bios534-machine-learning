#!/bin/sh
# Rebuild INSTALL.docx from INSTALL.md. Run from anywhere.
set -e
root=$(cd "$(dirname "$0")/.." && pwd)
pandoc "$root/INSTALL.md" \
    --reference-doc="$root/tools/reference.docx" \
    --no-highlight \
    -o "$root/INSTALL.docx"
echo "wrote $root/INSTALL.docx"
