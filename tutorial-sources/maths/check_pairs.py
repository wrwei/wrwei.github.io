"""Compare the structure and executable examples of matching maths lessons."""
from collections import Counter
from pathlib import Path
import re

from make_topics import MATHS

FENCE = re.compile(r"^```(\w+)([^\n]*\n.*?)^```[ \t]*$", re.M | re.S)


def destination(link, lang):
    """Compare localised lesson and study path links, preserving the fragment."""
    if ":" in link or link.startswith("//"):
        return link
    # MkDocs study paths use directories, whereas lesson files have suffixes.
    guide = re.fullmatch(r"(\.\./[\w-]+/study-path/)(zh/)?([?#].*)?", link)
    if guide:
        target = "zh" if guide[2] else "en"
        key = "guide" if target == lang else f"wrong-language-{lang}"
        return f"{key}:{guide[1]}{guide[3] or ''}"
    # Standalone bilingual examples can share one page and select the UI by query.
    link = re.sub(rf"([?&]lang=){lang}(?=[&#]|$)", r"\1current", link)
    return re.sub(rf"_{lang.upper()}(?=\.html(?:[?#]|$))", "", link)



def signature(text, lang):
    """Keep the order of lesson components, but allow links to move in translation."""
    blocks = FENCE.findall(text)
    quiz = [re.findall(r"^(?:\? |- \[[ x]\])", body, re.M)
            for kind, body in blocks if kind == "quiz"]
    prose = FENCE.sub("", text)
    examples = []
    for kind, body in blocks:
        if kind == "valuetable":
            # Translated column headings use LaTeX text inside the formula.
            body = re.sub(r"\\text\{[^{}]*\}", "LABEL", body)
        if kind in {"python", "output", "check", "valuetable"}:
            examples.append((kind, body))
    exercises = re.findall(r"^:{3,} exercise (.+)$", prose, re.M)
    links = re.findall(r"\]\(([^() \n]+)\)", prose)
    header = prose.split("---", 2)[1] if prose.startswith("---\n") else ""
    return {
        "metadata fields and list items": re.findall(r"^(?:[a-zA-Z]+:|  - )", header, re.M),
        "headings": re.findall(r"^#{1,6} ", prose, re.M),
        "lesson settings": re.findall(r"^(?:part|minutes):.*$", prose, re.M),
        "display equation delimiters": prose.count("$$"),
        "anchors": re.findall(r"\{#([\w-]+)\}", prose),
        "sections": re.findall(r"^ *:{3,} +(\w+)\b", prose, re.M),
        "exercise settings": [s if s.startswith("#") else s.count("★") for s in exercises],
        "figures and widgets": re.findall(r"^::: (?:figure|widget) .+$", prose, re.M),
        "labs": re.findall(r"\{\{LAB:(.*?)\}\}", prose),
        "links": Counter(destination(link, lang) for link in links),
        "quiz keys": quiz,
        "saved responses": re.findall(r'data-key="([^"]+)"', prose),
        "examples": examples,
    }


def main():
    root = Path(__file__).resolve().parent.parent
    errors = []
    count = 0
    for folder, *_ in MATHS.values():
        source = root / folder / "src"
        en, zh = ({p.name: p for p in (source / lang).glob("*.md")} for lang in ("en", "zh"))
        if not en or not zh:
            errors.append(f"{folder}: missing lesson sources")
        for name in sorted(en.keys() ^ zh.keys()):
            missing = "zh" if name in en else "en"
            errors.append(f"{folder}: missing {missing}/{name}")
        for name in sorted(en.keys() & zh.keys()):
            a = signature(en[name].read_text(encoding="utf-8"), "en")
            b = signature(zh[name].read_text(encoding="utf-8"), "zh")
            for field in a:
                if a[field] != b[field]:
                    errors.append(f"{folder}/{name}: different {field}")
            count += 1
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {count} English and Chinese page pairs in {len(MATHS)} maths tutorials")


if __name__ == "__main__":
    main()
