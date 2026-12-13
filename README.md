# Asrorbek Hasanov — shaxsiy akademik sahifa

Yarimo‘tkazgichlar fizikasi tadqiqotchisining 3 tilli (UZ / EN / RU) akademik sahifasi.
Oddiy HTML, CSS va JavaScript; GitHub Pages'da ishlaydi.

- UZ: https://asrorbek-khasanov.github.io/Homepage/
- EN: https://asrorbek-khasanov.github.io/Homepage/en/
- RU: https://asrorbek-khasanov.github.io/Homepage/ru/

## Tuzilma

| Fayl | Vazifasi |
| --- | --- |
| `template.html` | Sahifa tuzilmasi |
| `publications.json` | Barcha ilmiy ishlar ro‘yxati (sahifadagi “Nashrlar” bo‘limi shundan yaratiladi) |
| `i18n.json` | Barcha matnlar 3 tilda |
| `build.py` | `index.html`, `en/index.html`, `ru/index.html` sahifalarini yaratadi |
| `style.css` | Dizayn; ranglar va o‘lchamlar `:root` tokenlarida |
| `script.js` | Menyu, nashrlar filtri, 3D memristor (Three.js + GSAP) |
| `assets/` | Portret, shriftlar, ikonkalar, GSAP |
| `papers/` | Maqolalarning PDF fayllari |
| `PRODUCT.md`, `DESIGN.md` | Sayt maqsadi va dizayn qoidalari |

`index.html`, `en/` va `ru/` qo‘lda tahrirlanmaydi: `template.html` yoki `i18n.json` ni o‘zgartirib, keyin ishga tushiring:

```bash
python build.py
```

Ko‘rish uchun: `python -m http.server 8000`, keyin http://localhost:8000

## Yangi nashr qo‘shish

1. `publications.json` ga yangi yozuv qo‘shing:

```json
{
 "n": 41,
 "cat": "intl",
 "title": "Ishning nomi",
 "venue": "To‘plam yoki jurnal. – Shahar, 2027. – B. 10–12.",
 "year": 2027,
 "coauthors": "Familiya I.O., Familiya I.O."
}
```

   `cat`: `art` — maqola, `intl` — xalqaro konferensiya, `rep` — respublika konferensiyasi, `book` — o‘quv qo‘llanma yoki dastur.
   Ixtiyoriy maydonlar: `"doi": "10.xxxx/..."`, `"pdf": "papers/fayl.pdf"` (PDF ni `papers/` ga qo‘ying).
2. `python build.py`, keyin `template.html` dagi statistika sonlarini (40 / 17 / 6) va `sitemap.xml` dagi `lastmod` sanasini yangilang.

## Google Scholar

`build.py` dagi `SCHOLAR_URL` ga profil havolasini yozib, `python build.py` ni ishga tushiring:
havola sahifaga va qidiruv tizimlari uchun metama’lumotlarga (`sameAs`) qo‘shiladi.
