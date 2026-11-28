# Zodiac Lanterns · 生肖廣東話

An interactive Chinese Zodiac Cantonese learning website crafted for **5-, 7-, and 9-year-old** native English-speaking children, built on evidence-based Hong Kong Cantonese pedagogy.

## Key Pedagogical & Feature Highlights

- **Pure Colloquial Cantonese (口語) in Hong Kong Traditional Characters** (`lang="zh-HK"`, `Noto Sans HK`): teaches authentic everyday Cantonese (`食飯`, `飲茶`, `睇`, `唔該`, `多謝`, `喺邊度`, `畀本書我`, `你食先`, `隻貓好得意呀`).
- **225 Pre-Generated Hong Kong Cantonese Neural Audio Clips** (`zh-HK-HiuMaanNeural` & `zh-HK-WanLungNeural`), including normal speed, slow speed (`🐢`), and context carrier phrases so kids hear Cantonese level tones (`T1/T3/T6`) inside natural speech.
- **Age-Stratified Tracks on One Device** (zero-login profile switcher persisted locally via `localStorage`):
  - **Age 5 (Little Explorer):** Jyutping hidden by default to protect English phonics; audio-first, visual tone-flight paths, Feed the Zodiac Guardian, musical mini-stories, and silly-speed Echo Parrot voice play.
  - **Age 7 (Story Builder):** Graphical Jyutping + 4 Spy Letters (`j, c, z, yu`), Frozen Ending Pop (`-p/-t/-k` checked tones), Radical Detective (`女, 飠, 火, 犭, 足, 目, 木`), Word Recipe Wok (`雪 + 糕 = 雪糕`), and graded stories.
  - **Age 9 (Quest Master):** Minimal-Pair Tone Detective (`湯/糖`, `書/樹`, `買/賣`, `食/色`), live microphone **Voice Pitch Rider**, Jyutping Speed Typer, Cantonese Sentence Forge, and story riddles.
- **Shared Zodiac Lantern Village & Sibling Co-Op:** All three siblings light up lanterns together across 6 playable Zodiac Guardian realms (🐭 Rat, 🐮 Ox, 🐯 Tiger, 🐰 Rabbit, 🐲 Dragon, 🐍 Snake) plus 6 tappable upcoming Zodiac previews (🐴 Horse through 🐖 Pig), a 2-player **Sibling Co-Op: Dim Sum Express** mode, an interactive **6-Tone & 12-Zodiac Soundboard**, a spaced-repetition **Lantern Word Book**, and a math-gated **Parent Corner** with offline **Dinner Table Missions**.

## Running Locally

```bash
npm install
npm run dev
```

## Deploying to GitHub Pages

This project is configured as a pure static site (`base: './'` in `vite.config.js`) with a ready-to-run workflow at `.github/workflows/deploy-pages.yml`:

1. Push your `main` branch to GitHub.
2. In your repository **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.
3. Every push to `main` builds and publishes the app (with all 225 pre-generated Cantonese MP3s and Zodiac artwork) automatically to `https://<username>.github.io/<repo>/`.

## Regenerating Pre-Generated Cantonese Audio

All 225 HK Cantonese MP3 clips live in `public/audio/` and are driven directly by `src/data/curriculum.json`:

```bash
pip install edge-tts
python3 scripts/generate_audio.py
```
