# Cosimo Miccoli – Personal Website

Sito statico (HTML + CSS + un piccolo JavaScript), costruito dal file Figma "Cosimo Website".
Non serve nessun programma di build: i file in questa cartella sono già il sito.

## Struttura

| File | Pagina Figma |
| --- | --- |
| `index.html` | Landing (lettere animate + scia di immagini) + Homepage (griglia dei lavori) |
| `taramelli.html`, `aedificante.html`, `emi-records.html`, `stone-island.html`, `philine-isabelle.html` | Work (una pagina per progetto) |
| `about.html` | About |
| `method.html` | Metodo / Method |
| `services.html` | Servizi / Services |
| `policy.html` | Cookie & Privacy Policy |
| `assets/css/style.css` | Tutti gli stili (desktop + mobile) |
| `assets/js/main.js` | Orologio UTC, animazione delle lettere, scia di immagini, comparsa dei lavori |
| `assets/img/` | Immagini ottimizzate per il web |

## Vedere il sito in locale

Apri un terminale in questa cartella ed esegui:

```bash
python3 -m http.server 8000
```

Poi apri http://localhost:8000 nel browser.

## Pubblicare su GitHub Pages

1. Crea un nuovo repository su GitHub (per esempio `personal-website`).
2. Da questa cartella:

```bash
git add .
git commit -m "Primo caricamento del sito"
git remote add origin https://github.com/<tuo-utente>/personal-website.git
git push -u origin main
```

3. Su GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, cartella `/ (root)`, poi **Save**.
4. Dopo un paio di minuti il sito sarà online su `https://<tuo-utente>.github.io/personal-website/`.

### Dominio personalizzato (cosimomiccoli.com)

In **Settings → Pages → Custom domain** inserisci `www.cosimomiccoli.com`. GitHub crea un file `CNAME`.
Poi, dal pannello del tuo provider del dominio, aggiungi un record `CNAME` per `www` che punta a `<tuo-utente>.github.io`.

## Aggiungere foto e video

Metti gli originali in una cartella dentro `assets/img/` e aggiungila a `.gitignore`: sul sito vanno solo le copie ottimizzate (JPG da 1800px, video MP4 H.264 da 1280px), così il repository resta leggero.

## Pagina "under construction"

La cartella `under-construction/` è una pagina autonoma (`index.html`, il disegno della formica in `img/ant.svg` e la favicon: `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`) da mettere online finché il sito completo non è pronto.
Per usarla su cosimomiccoli.com, carica **il contenuto** di quella cartella nella radice del repository pubblicato (o del tuo hosting attuale) al posto della pagina di oggi.
