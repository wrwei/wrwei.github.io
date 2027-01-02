"""Generate paired lesson lists from published titles and check AI navigation."""
import argparse
from collections import Counter
from html import unescape
from pathlib import Path
import re
import sys

SOURCES = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SOURCES / "computer-science"))
from check import check as check_courses
from check_site import page_checks, parse

DIRECTORY = "artificial-intelligence"
DOCS = SOURCES.parent / "docs/tutorials"
MARKER = "<!-- course links -->"
COURSES = (
    ("ai", "AI: From Machine Learning to Large Language Models", "从机器学习到大语言模型", 10),
    ("tabular-learning", "Supervised Learning for Tabular Data", "表格数据的监督学习", 7),
    ("unsupervised-learning", "Unsupervised Learning", "无监督学习", 7),
    ("model-evaluation", "Evaluating Machine Learning Models", "机器学习模型评估", 7),
    ("knowledge-representation", "Knowledge Representation and Reasoning", "知识表示与推理", 7),
    ("constraint-solving", "Constraint Satisfaction", "约束满足", 7),
    ("probabilistic-reasoning", "Probabilistic Reasoning", "概率推理", 7),
    ("information-retrieval", "Information Retrieval", "信息检索", 7),
    ("ai-search", "Search and Planning", "搜索与规划", 7),
    ("rl", "Reinforcement Learning", "强化学习", 12),
    ("agent", "AI Agents", "构建 AI 智能体", 15),
    ("robotics", "Robotics", "机器人学", 7),
    ("computer-vision", "Computer Vision", "计算机视觉", 7),
    ("speech-recognition", "Speech Recognition", "语音识别", 7),
    ("natural-language-processing", "Natural Language Processing", "自然语言处理", 7),
    ("recommender-systems", "Recommender Systems", "推荐系统", 7),
    ("llm", "Foundation Models and Pre-training", "基础模型与预训练", 20),
    ("pretrain", "Pretraining in Practice", "预训练实战", 12),
    ("ai-systems", "Systems for AI", "AI 系统", 8),
    ("triton", "GPU Kernels with Triton", "用 Triton 编写 GPU kernel", 12),
)
CORE = (
    "tabular-learning", "unsupervised-learning", "model-evaluation",
    "knowledge-representation", "constraint-solving", "probabilistic-reasoning",
    "information-retrieval", "ai-search", "robotics",
    "computer-vision", "speech-recognition", "natural-language-processing", "recommender-systems",
)
LEGACY = {key: n for key, _, _, n in COURSES if key not in CORE}


def lesson_title(path):
    # The overview prefixes module numbers. Agents uses a dash inside titles.
    html = path.read_text(encoding="utf-8")
    title = unescape(re.search(r"<title>(.*?)</title>", html, re.S)[1]).strip()
    if path.parent.name == "ai":
        title = re.sub(r"^(?:Module|模块)\s*\d+[:：]\s*", "", title.split(" — ")[0])
    elif path.parent.name != "agent":
        title = title.rsplit(" · ", 1)[0]
    return title


def updated(lang):
    zh = lang == "zh"
    path = DOCS / DIRECTORY / "study-path" / ("zh" if zh else "") / "index.md"
    content, marker, _ = path.read_text(encoding="utf-8").partition(MARKER)
    if not marker:
        raise ValueError(f"Missing {MARKER} in {path}")
    prefix, suffix = ("../../../", "ZH") if zh else ("../../", "EN")
    parts = [content + marker + "\n"]
    for course, en_title, zh_title, count in COURSES:
        parts += ['<details class="rw-path-check" markdown="1">',
                  f"<summary>{zh_title if zh else en_title}</summary>\n"]
        for n in range(1, count + 1):
            name = f"module_{n:02}_{suffix}.html"
            title = lesson_title(DOCS / course / name)
            parts.append(f"{n}. [{title}]({prefix}{course}/{name})")
        parts.append("\n</details>\n")
    return path, "\n".join(parts)


def check(root):
    check_courses(root, DIRECTORY, CORE, LEGACY, guide_source=updated)
    base = root / "tutorials"
    issues, totals = [], Counter()
    require, verify = page_checks(root, issues, totals)
    # A composed accent looks identical in the browser but shifts every
    # subsequent offset in the raw-message example and the first table.
    message = "🌿 Cafe\u0301 在哪？"
    for language in ("EN", "ZH"):
        lesson = base / "natural-language-processing" / f"module_01_{language}.html"
        text = unescape(lesson.read_text(encoding="utf-8"))
        require(f"<code>{message}</code>" in text, lesson, "raw message must retain the combining accent")
        require(f"<td>{message[2:7]}</td>" in text, lesson, "name must match raw code points [2,7)")
    for course, count in LEGACY.items():
        directory = base / course
        for lang, subdir in (("EN", ""), ("ZH", "zh")):
            guide = base / DIRECTORY / "study-path" / subdir / "index.html"
            files = sorted(directory.glob(f"module_*_{lang}.html"))
            require(len(files) == count, directory, f"unexpected module count in {lang}")
            for file in files:
                require(any(link.endswith(f"/{course}/{file.name}") for link in parse(guide).links),
                        guide, f"missing {course}/{file.name}")
                totals["module pages"] += 1
        for page in sorted(directory.glob("*.html")):
            verify(page)
    print("Existing series:", ", ".join(f"{n} {key}" for key, n in totals.items()))
    if issues:
        raise SystemExit("\n".join(issues))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--update", action="store_true")
    cli.add_argument("site", type=Path, nargs="?", default=Path("site"))
    args = cli.parse_args()
    if args.update:
        for language in ("en", "zh"):
            file, content = updated(language)
            file.write_text(content, encoding="utf-8")
    else:
        check(args.site.resolve())
