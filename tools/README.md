# tools

Nothing here is needed to run the lectures. It exists to rebuild `INSTALL.docx`,
the Word copy of the install instructions.

`INSTALL.md` is the source of truth. After editing it, from the course folder:

```bash
pandoc INSTALL.md --reference-doc=tools/reference.docx --no-highlight -o INSTALL.docx
```

That is the whole build. `tools/build-docx.sh` runs it for you.

## reference.docx

A pandoc reference document: an otherwise empty Word file whose *styles* pandoc
copies into the output. It is what makes the headings blue, the code blocks
shaded with a blue rule, blockquotes into amber callout boxes, and the table
header dark.

To change how the Word version looks, **open `reference.docx` in Word, edit the
styles, and save it.** No code involved. The styles that matter:

| Style | Controls |
|---|---|
| Normal | body text |
| Heading 1 | the document title (`#`) |
| Heading 2 | section headings (`##`) |
| Heading 3 | sub-headings (`###`), including each troubleshooting entry |
| Source Code | fenced code blocks |
| Verbatim Char | inline `code` |
| Block Text | blockquotes, shown as callout boxes |
| Table | the environments table |

`build_reference.py` regenerates `reference.docx` from scratch, starting from
pandoc's default. You only need it if `reference.docx` is lost or if you would
rather define the design in code than in Word:

```bash
cd tools
pandoc -o default-reference.docx --print-default-data-file reference.docx
python3 build_reference.py reference.docx
rm default-reference.docx
```

(The script expects pandoc's default to be named `reference.docx` in the
current directory, so run it in a scratch folder if you want to keep the
existing one.)

## Markdown conventions INSTALL.md relies on

- `###` for sub-headings. Bold text on its own line renders as a heading on
  GitHub but comes out as ordinary bold in Word.
- Blockquotes (`>`) for anything that should be a callout box.
- A blank line after every heading.
