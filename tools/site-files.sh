#!/bin/sh
# Copies only the website's own files into a folder, for GitHub to publish (.github/workflows/publish.yml).
# The working notes (CLAUDE.md, NOTES.md, SETUP.md), tools/ and cms/ stay in the repository and are not published.
# A new file or folder at the top of the repository must be put in SITE or KEPT: until it is, this stops and
# nothing is published, so a new page is never left out unnoticed. Usage: sh tools/site-files.sh <an empty folder>
set -eu
SITE="admin advisories centers confirm css images intake-forms js portal CNAME robots.txt"   # and every .html file at the top
KEPT="CLAUDE.md NOTES.md SETUP.md cms tools"
out=$1
mkdir -p "$out"
for f in *; do
  case " $KEPT " in *" $f "*) continue ;; esac
  case "$f" in
    *.html) ;;
    *) case " $SITE " in *" $f "*) ;; *) echo "Not published: '$f' is in neither list in tools/site-files.sh"; exit 1 ;; esac ;;
  esac
  cp -R "$f" "$out/"
done
echo "$(find "$out" -type f | wc -l) files to publish"
