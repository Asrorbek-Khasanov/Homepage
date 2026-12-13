#!/usr/bin/env python3
"""Build the three language pages from template.html + i18n.json.

    python build.py

Writes index.html (UZ), en/index.html and ru/index.html.
Edit texts in i18n.json, page structure in template.html, then run this.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = "https://asrorbek-khasanov.github.io/Homepage/"

# Paste your Google Scholar profile link here (e.g. https://scholar.google.com/citations?user=XXXX)
# and run the build again: it is added to the page and to the search metadata.
SCHOLAR_URL = ""

SAME_AS = [
    "https://t.me/Asrorbek_physicist",
    "https://www.instagram.com/asrorbek_khasanov_02/",
    "https://www.facebook.com/profile.php?id=100086307325586",
    "https://www.youtube.com/@Comsoltutorials",
    "https://github.com/Asrorbek-Khasanov",
]

LANGS = {
    "uz": {"dir": "", "locale": "uz_UZ"},
    "en": {"dir": "en/", "locale": "en_US"},
    "ru": {"dir": "ru/", "locale": "ru_RU"},
}

ELEMENT = re.compile(r'<(\w+)([^>]*?)\s+data-i18n="([^"]+)"([^>]*)>(.*?)</\1>', re.S)
ATTRS = re.compile(r'<[^>]*\sdata-i18n-attr="([^"]+)"[^>]*>')


def esc_attr(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")


def strip_tags(s):
    return re.sub(r"<[^>]+>", "", s)


def render(template, dict_, lang):
    conf = LANGS[lang]
    base = "../" if conf["dir"] else ""
    sub = {
        "lang": lang,
        "base": base,
        "url": SITE + conf["dir"],
        "og_locale": conf["locale"],
        "home_uz": base or "./",
        "home_en": base + "en/",
        "home_ru": base + "ru/",
    }
    for l in LANGS:
        sub["cur_" + l] = 'aria-current="page"' if l == lang else ""
    same_as = SAME_AS + ([SCHOLAR_URL] if SCHOLAR_URL else [])
    sub["sameas"] = ", ".join(json.dumps(u) for u in same_as)
    sub["scholar_link"] = (
        f'          <li><a href="{SCHOLAR_URL}" rel="me noopener" target="_blank">'
        '<svg class="icon" aria-hidden="true"><use href="#i-scholar" /></svg><span>Google Scholar</span></a></li>'
        if SCHOLAR_URL else ""
    )

    def key(k):
        if k not in dict_:
            raise KeyError(f"{lang}: missing key {k}")
        return dict_[k]

    def el(m):
        tag, pre, k, post, _ = m.groups()
        value = key(k)
        if tag == "title":
            value = strip_tags(value)
        return f"<{tag}{pre}{post}>{value}</{tag}>"

    def attrs(m):
        tagtext = m.group(0)
        for pair in m.group(1).split(";"):
            name, k = pair.split(":", 1)
            val = esc_attr(strip_tags(key(k)))
            pat = re.compile(r'(\s%s=")[^"]*(")' % re.escape(name))
            if pat.search(tagtext):
                tagtext = pat.sub(lambda mm: mm.group(1) + val + mm.group(2), tagtext, count=1)
            else:
                tagtext = re.sub(r"(\s*/?>)$", f' {name}="{val}"\\1', tagtext, count=1)
        return re.sub(r'\sdata-i18n-attr="[^"]+"', "", tagtext)

    html = ELEMENT.sub(el, template)
    html = ELEMENT.sub(el, html)  # second pass for nested keys
    html = ATTRS.sub(attrs, html)
    html = html.replace("<!--SPRITE-->", (ROOT / "assets/icons.svg").read_text(encoding="utf-8").strip())
    for k, v in sub.items():
        html = html.replace("{{" + k + "}}", v)
    html = re.sub(r" +>", ">", html)
    left = re.findall(r"\{\{\w+\}\}|data-i18n", html)
    if left:
        raise SystemExit(f"{lang}: unresolved {sorted(set(left))}")
    return html


def main():
    template = (ROOT / "template.html").read_text(encoding="utf-8")
    texts = json.loads((ROOT / "i18n.json").read_text(encoding="utf-8"))
    for lang, conf in LANGS.items():
        out = ROOT / conf["dir"] / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render(template, texts[lang], lang), encoding="utf-8")
        print("wrote", out.relative_to(ROOT))


if __name__ == "__main__":
    main()
