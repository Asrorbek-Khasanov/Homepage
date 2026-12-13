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
SCHOLAR_URL = "https://scholar.google.com/citations?user=aqGnW-0AAAAJ"
SCOPUS_URL = "https://www.scopus.com/authid/detail.uri?authorId=60519451100"
ORCID_URL = "https://orcid.org/0009-0008-7976-667X"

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


CATS = ["art", "intl", "rep", "book"]


def h(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def pubs_html(base):
    """Publication list from publications.json, grouped by category, newest first."""
    pubs = json.loads((ROOT / "publications.json").read_text(encoding="utf-8"))
    out = ['      <div class="pfilter" role="group" data-i18n-attr="aria-label:pubs.filter" aria-label="" hidden>',
           f'        <button type="button" class="pfilter__b" data-filter="all" aria-pressed="true"><span data-i18n="pubs.all">Hammasi</span> <span class="pfilter__n">{len(pubs)}</span></button>']
    for c in CATS:
        n = sum(1 for p in pubs if p["cat"] == c)
        out.append(f'        <button type="button" class="pfilter__b" data-filter="{c}" aria-pressed="false"><span data-i18n="pubs.cat.{c}">{c}</span> <span class="pfilter__n">{n}</span></button>')
    out.append("      </div>")
    for c in CATS:
        items = sorted((p for p in pubs if p["cat"] == c), key=lambda p: (-(p["year"] or 0), p["n"]))
        items.sort(key=lambda p: not p.get("featured"))
        out.append(f'      <section class="pgroup" data-cat="{c}" aria-labelledby="pg-{c}">')
        out.append(f'        <h3 class="pgroup__h" id="pg-{c}"><span data-i18n="pubs.cat.{c}">{c}</span><span class="pgroup__n">{len(items)}</span></h3>')
        out.append('        <ol class="plist">')
        for p in items:
            cls = "pub pub--feature" if p.get("featured") else "pub"
            year = str(p["year"]) if p["year"] else "—"
            lines = [f'          <li class="{cls}">', f'            <span class="pub__y">{year}</span>', '            <div class="pub__body">']
            if p.get("featured"):
                lines.append('              <span class="stamp" data-i18n="pubs.journal">Xalqaro jurnal</span>')
            lines.append(f'              <p class="pub__title">{h(p["title"])}</p>')
            if p.get("authors"):
                a = h(p["authors"]).replace("A. Hasanov", "<b>A. Hasanov</b>")
                lines.append(f'              <p class="pub__authors">{a}</p>')
            elif p["coauthors"]:
                lines.append(f'              <p class="pub__authors"><span data-i18n="pubs.co">Hammualliflar:</span> {h(p["coauthors"])}</p>')
            lines.append(f'              <p class="pub__venue">{h(p["venue"])}</p>')
            links = []
            if p.get("pdf"):
                links.append(f'<a class="btn btn--sm" href="{base}{p["pdf"]}" target="_blank" rel="noopener"><svg class="icon" aria-hidden="true"><use href="#i-pdf" /></svg>PDF</a>')
            if p.get("doi"):
                links.append(f'<a class="btn btn--sm" href="https://doi.org/{p["doi"]}" target="_blank" rel="noopener"><svg class="icon" aria-hidden="true"><use href="#i-link" /></svg>DOI {p["doi"]}</a>')
            if links:
                lines.append('              <p class="pub__links">' + " ".join(links) + "</p>")
            lines += ["            </div>", "          </li>"]
            out += lines
        out += ["        </ol>", "      </section>"]
    return "\n".join(out)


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
    same_as = SAME_AS + [u for u in (SCHOLAR_URL, SCOPUS_URL, ORCID_URL) if u]
    sub["sameas"] = ", ".join(json.dumps(u) for u in same_as)
    profiles = [(SCHOLAR_URL, "i-scholar", "Google Scholar", "Asrorbek Hasanov"),
                (SCOPUS_URL, "i-scopus", "Scopus", "ID 60519451100"),
                (ORCID_URL, "i-orcid", "ORCID", "0009-0008-7976-667X")]
    sub["scholar_link"] = "\n".join(
        f'          <li><a href="{u}" rel="me noopener" target="_blank">'
        f'<svg class="icon" aria-hidden="true"><use href="#{ic}" /></svg><span>{n}</span><span class="mono">{d}</span></a></li>'
        for u, ic, n, d in profiles if u)
    sub["scopus"] = SCOPUS_URL
    sub["orcid"] = ORCID_URL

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

    template = template.replace("<!--PUBS-->", pubs_html(base))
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
