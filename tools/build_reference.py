"""Build tools/reference.docx: pandoc's default reference, restyled for BIOS 534.

Run from this directory after `pandoc -o reference.docx --print-default-data-file reference.docx`.
"""
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

SRC = Path("reference.docx")
WORK = Path("build")
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "reference-bios534.docx")

ACCENT = "1F4E79"   # deep blue
INK = "1A1A1A"
SUBTLE = "2E2E2E"
RULE = "C8CDD3"
CODEBG = "F2F3F5"
CODEFG = "A3246B"
CALLBG = "FFF8E1"
CALLBAR = "E0A800"
LINK = "0563C1"
BODY = "Calibri"
HEAD = "Arial"
MONO = "Consolas"


def fonts(name):
    return f'<w:rFonts w:ascii="{name}" w:hAnsi="{name}" w:cs="{name}" w:eastAsia="{name}"/>'


STYLES = {
    "Normal": f"""
<w:style w:type="paragraph" w:default="1" w:styleId="Normal">
  <w:name w:val="Normal"/>
  <w:pPr><w:spacing w:before="0" w:after="140" w:line="276" w:lineRule="auto"/></w:pPr>
  <w:rPr>{fonts(BODY)}<w:color w:val="{INK}"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>
</w:style>""",

    # '#' in the Markdown: the document title
    "Heading1": f"""
<w:style w:type="paragraph" w:styleId="Heading1">
  <w:name w:val="heading 1"/>
  <w:basedOn w:val="Normal"/>
  <w:next w:val="Normal"/>
  <w:qFormat/>
  <w:pPr>
    <w:keepNext/>
    <w:pBdr><w:bottom w:val="single" w:sz="8" w:space="8" w:color="{ACCENT}"/></w:pBdr>
    <w:spacing w:before="0" w:after="240" w:line="276" w:lineRule="auto"/>
    <w:outlineLvl w:val="0"/>
  </w:pPr>
  <w:rPr>{fonts(HEAD)}<w:b/><w:color w:val="{ACCENT}"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr>
</w:style>""",

    # '##': section headings
    "Heading2": f"""
<w:style w:type="paragraph" w:styleId="Heading2">
  <w:name w:val="heading 2"/>
  <w:basedOn w:val="Normal"/>
  <w:next w:val="Normal"/>
  <w:qFormat/>
  <w:pPr>
    <w:keepNext/>
    <w:spacing w:before="360" w:after="140" w:line="276" w:lineRule="auto"/>
    <w:outlineLvl w:val="1"/>
  </w:pPr>
  <w:rPr>{fonts(HEAD)}<w:b/><w:color w:val="{ACCENT}"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>
</w:style>""",

    # '###': sub-headings, including every troubleshooting entry
    "Heading3": f"""
<w:style w:type="paragraph" w:styleId="Heading3">
  <w:name w:val="heading 3"/>
  <w:basedOn w:val="Normal"/>
  <w:next w:val="Normal"/>
  <w:qFormat/>
  <w:pPr>
    <w:keepNext/>
    <w:spacing w:before="260" w:after="90" w:line="276" w:lineRule="auto"/>
    <w:outlineLvl w:val="2"/>
  </w:pPr>
  <w:rPr>{fonts(HEAD)}<w:b/><w:color w:val="{SUBTLE}"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr>
</w:style>""",

    # blockquotes become callout boxes
    "BlockText": f"""
<w:style w:type="paragraph" w:styleId="BlockText">
  <w:name w:val="Block Text"/>
  <w:basedOn w:val="Normal"/>
  <w:pPr>
    <w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="{CALLBAR}"/></w:pBdr>
    <w:shd w:val="clear" w:color="auto" w:fill="{CALLBG}"/>
    <w:spacing w:before="140" w:after="180" w:line="276" w:lineRule="auto"/>
    <w:ind w:left="316" w:right="216"/>
  </w:pPr>
</w:style>""",

    # inline `code`
    "VerbatimChar": f"""
<w:style w:type="character" w:styleId="VerbatimChar">
  <w:name w:val="Verbatim Char"/>
  <w:basedOn w:val="DefaultParagraphFont"/>
  <w:rPr>{fonts(MONO)}<w:color w:val="{CODEFG}"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>
</w:style>""",

    "Hyperlink": f"""
<w:style w:type="character" w:styleId="Hyperlink">
  <w:name w:val="Hyperlink"/>
  <w:basedOn w:val="DefaultParagraphFont"/>
  <w:rPr><w:color w:val="{LINK}"/><w:u w:val="single"/></w:rPr>
</w:style>""",

    "Table": f"""
<w:style w:type="table" w:styleId="Table">
  <w:name w:val="Table"/>
  <w:tblPr>
    <w:tblBorders>
      <w:top w:val="single" w:sz="4" w:space="0" w:color="{RULE}"/>
      <w:left w:val="single" w:sz="4" w:space="0" w:color="{RULE}"/>
      <w:bottom w:val="single" w:sz="4" w:space="0" w:color="{RULE}"/>
      <w:right w:val="single" w:sz="4" w:space="0" w:color="{RULE}"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="{RULE}"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="{RULE}"/>
    </w:tblBorders>
    <w:tblCellMar>
      <w:top w:w="80" w:type="dxa"/><w:left w:w="120" w:type="dxa"/>
      <w:bottom w:w="80" w:type="dxa"/><w:right w:w="120" w:type="dxa"/>
    </w:tblCellMar>
  </w:tblPr>
  <w:tblStylePr w:type="firstRow">
    <w:rPr>{fonts(HEAD)}<w:b/><w:color w:val="FFFFFF"/><w:sz w:val="20"/></w:rPr>
    <w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="{ACCENT}"/></w:tcPr>
  </w:tblStylePr>
  <w:tblStylePr w:type="band2Horz">
    <w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="F7F9FB"/></w:tcPr>
  </w:tblStylePr>
</w:style>""",
}

# pandoc invents this one when a document has a code block; defining it here wins
SOURCE_CODE = f"""
<w:style w:type="paragraph" w:customStyle="1" w:styleId="SourceCode">
  <w:name w:val="Source Code"/>
  <w:basedOn w:val="Normal"/>
  <w:pPr>
    <w:pBdr><w:left w:val="single" w:sz="12" w:space="6" w:color="{ACCENT}"/></w:pBdr>
    <w:shd w:val="clear" w:color="auto" w:fill="{CODEBG}"/>
    <w:spacing w:before="100" w:after="160" w:line="252" w:lineRule="auto"/>
    <w:ind w:left="316" w:right="172"/>
  </w:pPr>
  <w:rPr>{fonts(MONO)}<w:color w:val="{INK}"/><w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr>
</w:style>"""

SECTPR = (
    '<w:sectPr>'
    '<w:pgSz w:w="12240" w:h="15840"/>'
    '<w:pgMar w:top="1300" w:right="1440" w:bottom="1300" w:left="1440" '
    'w:header="720" w:footer="720" w:gutter="0"/>'
    '</w:sectPr>'
)


def collapse(xml):
    """One line, so the result is diff-stable and cannot break on stray newlines."""
    return re.sub(r">\s+<", "><", xml.strip())


def main():
    if WORK.exists():
        shutil.rmtree(WORK)
    with zipfile.ZipFile(SRC) as z:
        z.extractall(WORK)

    styles_path = WORK / "word" / "styles.xml"
    xml = styles_path.read_text(encoding="utf-8")

    for style_id, replacement in STYLES.items():
        pattern = re.compile(
            r'<w:style\b[^>]*w:styleId="%s"\s*>.*?</w:style>' % re.escape(style_id),
            re.S,
        )
        xml, n = pattern.subn(collapse(replacement), xml)
        if n != 1:
            raise SystemExit(f"expected one {style_id} style, replaced {n}")

    if "SourceCode" in xml:
        raise SystemExit("SourceCode already defined; adjust the script")
    xml = xml.replace("</w:styles>", collapse(SOURCE_CODE) + "</w:styles>")
    styles_path.write_text(xml, encoding="utf-8")

    doc_path = WORK / "word" / "document.xml"
    doc = doc_path.read_text(encoding="utf-8")
    if "<w:sectPr />" not in doc and "<w:sectPr/>" not in doc:
        raise SystemExit("no empty sectPr to replace")
    doc = doc.replace("<w:sectPr />", SECTPR).replace("<w:sectPr/>", SECTPR)
    doc_path.write_text(doc, encoding="utf-8")

    if OUT.exists():
        OUT.unlink()
    subprocess.run(["zip", "-XrDyq", str(OUT.resolve()), "."], cwd=WORK, check=True)
    print("wrote", OUT)


main()
