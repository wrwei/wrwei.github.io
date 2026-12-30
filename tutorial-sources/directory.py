"""Use the existing Chinese subject guides for the names in the tutorial directory."""
import posixpath
import re

from mkdocs.exceptions import PluginError


def translated_courses(guide):
    """Key the course and its branch by target, independent of the order of the headings."""
    result = {}
    branch = course = None
    for line in guide.content_string.splitlines():
        if line.startswith("## "):
            branch = line[3:].split(" {")[0].strip()
        elif line.startswith("### "):
            course = line[4:].strip()
        elif course and (link := re.search(r"\[English\]\(([^)]+)\)", line)):
            key = posixpath.normpath(posixpath.join(posixpath.dirname(guide.src_uri), link[1]))
            if not branch or key in result:
                raise PluginError(f"Missing branch or duplicate course {key} in {guide.src_uri}")
            result[key] = (branch, course)
            course = None
    return result


def on_page_context(context, *, page, **kwargs):
    if page.meta.get("template") != "tutorials.html":
        return
    files = {f.src_uri: f for f in context["pages"]}
    titles, branches = {}, {}
    for subject in page.parent.children:
        if not subject.is_section:
            continue
        guide, *entries = subject.children
        zh = files[guide.url + "zh/index.md"]
        titles[guide.url] = zh.page.title
        courses = translated_courses(zh)
        for entry in entries:
            if not entry.is_section:
                titles[entry.url] = files[entry.url + "zh/index.md"].page.title
                continue
            labels = set()
            for item in entry.children:
                path = item.file.src_uri
                if path not in courses:
                    raise PluginError(f"Missing course {path} in {zh.src_uri}")
                branch, titles[item.url] = courses.pop(path)
                labels.add(branch)
            if len(labels) != 1:
                raise PluginError(f"Check the grouping of {entry.title} in {zh.src_uri}")
            branches[entry.children[0].url] = labels.pop()
        if courses:
            raise PluginError(f"Courses from {zh.src_uri} missing in navigation: {list(courses)}")
    context.update(directory_titles=titles, directory_branches=branches)
