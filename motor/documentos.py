"""Mostra o texto de documentos do Word, PowerPoint e Excel. PDF, texto e imagem o Claude lê direto.

Uso: python motor/documentos.py <arquivo> [<arquivo> ...]
"""

import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree


def name_of(element):
    return element.tag.rsplit("}", 1)[-1]


def text_inside(element):
    return "".join(child.text or "" for child in element.iter() if name_of(child) == "t")


def paragraphs(xml):
    for element in ElementTree.fromstring(xml).iter():
        if name_of(element) == "p" and (text := text_inside(element)).strip():
            yield text


def in_order(names, pattern):
    found = [(int(match.group(1)), name) for name in names if (match := re.fullmatch(pattern, name))]
    return [name for _, name in sorted(found)]


def word(file):
    yield from paragraphs(file.read("word/document.xml"))


def powerpoint(file):
    for number, name in enumerate(in_order(file.namelist(), r"ppt/slides/slide(\d+)\.xml"), 1):
        yield f"--- slide {number}"
        yield from paragraphs(file.read(name))


def excel(file):
    names = file.namelist()
    shared = []
    if "xl/sharedStrings.xml" in names:
        shared = [text_inside(item) for item in ElementTree.fromstring(file.read("xl/sharedStrings.xml"))]
    for number, name in enumerate(in_order(names, r"xl/worksheets/sheet(\d+)\.xml"), 1):
        yield f"--- planilha {number}"
        for row in ElementTree.fromstring(file.read(name)).iter():
            if name_of(row) != "row":
                continue
            cells = []
            for cell in row:
                value = next((child.text for child in cell if name_of(child) == "v"), None)
                if cell.get("t") == "s" and value is not None:
                    value = shared[int(value)]
                elif cell.get("t") == "inlineStr":
                    value = text_inside(cell)
                if value:
                    cells.append(value)
            if cells:
                yield " | ".join(cells)


READERS = {".docx": word, ".pptx": powerpoint, ".xlsx": excel}

if len(sys.argv) < 2:
    sys.exit("uso: python motor/documentos.py <arquivo> [<arquivo> ...]")
sys.stdout.reconfigure(encoding="utf-8")
for path in map(Path, sys.argv[1:]):
    print(f"===== {path.name}")
    reader = READERS.get(path.suffix.lower())
    if not reader:
        print("Este formato não passa por aqui: abra o arquivo direto (PDF, texto, imagem) ou peça em .docx, .pptx ou .xlsx.")
        continue
    with zipfile.ZipFile(path) as file:
        print("\n".join(reader(file)))
