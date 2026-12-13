# Asrorbek Hasanov — shaxsiy akademik sahifa

Yarimo‘tkazgichlar fizikasi tadqiqotchisining 3 tilli (UZ / EN / RU) akademik sahifasi.
Oddiy HTML, CSS va JavaScript; GitHub Pages'da ishlaydi.

- UZ: https://asrorbek-khasanov.github.io/Homepage/
- EN: https://asrorbek-khasanov.github.io/Homepage/en/
- RU: https://asrorbek-khasanov.github.io/Homepage/ru/

## Tuzilma

| Fayl | Vazifasi |
| --- | --- |
| `template.html` | Sahifa tuzilmasi (nashrlar ro‘yxati shu yerda) |
| `i18n.json` | Barcha matnlar 3 tilda |
| `build.py` | `index.html`, `en/index.html`, `ru/index.html` sahifalarini yaratadi |
| `style.css` | Dizayn; ranglar va o‘lchamlar `:root` tokenlarida |
| `script.js` | Mavzu, mobil menyu, 1-rasm (memristor modeli, GSAP) |
| `assets/` | Portret, shriftlar, ikonkalar, GSAP |
| `papers/` | Maqolalarning PDF fayllari |
| `PRODUCT.md`, `DESIGN.md` | Sayt maqsadi va dizayn qoidalari |

`index.html`, `en/` va `ru/` qo‘lda tahrirlanmaydi: `template.html` yoki `i18n.json` ni o‘zgartirib, keyin ishga tushiring:

```bash
python build.py
```

Ko‘rish uchun: `python -m http.server 8000`, keyin http://localhost:8000

## Yangi nashr qo‘shish

1. PDF faylni `papers/` papkasiga qo‘ying.
2. `template.html` dagi tegishli yil (`bib-year`) ichiga mavjud `<li class="bib__item">` blokini nusxalang. Yangi yil bo‘lsa, butun `bib-year` blokini nusxalang.
3. Sarlavha, mualliflar (`<b>A. Hasanov</b>`), jurnal/konferensiya, PDF va DOI havolasini almashtiring. Jurnal maqolasi uchun belgiga `abbr--journal` klassini qo‘shing.
4. `python build.py`, keyin `sitemap.xml` dagi `lastmod` sanasini yangilang.

## Google Scholar

`build.py` dagi `SCHOLAR_URL` ga profil havolasini yozib, `python build.py` ni ishga tushiring:
havola sahifaga va qidiruv tizimlari uchun metama’lumotlarga (`sameAs`) qo‘shiladi.
