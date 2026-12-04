#!/usr/bin/env bash
set -u
BASE=/home/user/alkhidmat-khawateen/public/images
mkdir -p "$BASE"/ref-hero "$BASE"/ref-programs "$BASE"/ref-news "$BASE"/ref-gallery
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
dl() { curl -sSL -A "$UA" -f "$1" -o "$2" && echo "OK  $2" || echo "FAIL $1"; }

# ---- Hero slider photos (alkhidmat.org) ----
dl "https://alkhidmat.org/backend/images/home-slider/IMG_6afaa4ab2cb3b1794811051.jpg" "$BASE/ref-hero/floods.jpg"
dl "https://alkhidmat.org/backend/images/home-slider/IMG_6ae0581ea1d321793087518.jpg" "$BASE/ref-hero/akim.jpg"
dl "https://alkhidmat.org/backend/images/home-slider/IMG_699c187254e881771837554.jpeg" "$BASE/ref-hero/zakat.jpg"

# ---- Programme illustrations (who-we-are) ----
W="https://alkhidmat.org/backend/images/modules/home/who-we-are"
dl "$W/1770803624698c51a84e95b.png" "$BASE/ref-programs/disaster.png"
dl "$W/1770803609698c51990112c.png" "$BASE/ref-programs/health.png"
dl "$W/1770803579698c517b7f429.png" "$BASE/ref-programs/education.png"
dl "$W/1770803563698c516ba69e8.png"  "$BASE/ref-programs/wash.png"
dl "$W/1770803549698c515d123bf.png" "$BASE/ref-programs/orphan.png"
dl "$W/1770803495698c51273f25b.png" "$BASE/ref-programs/banoqabil.png"
dl "$W/1770803455698c50ff7e805.png" "$BASE/ref-programs/microfinance.png"
dl "$W/1770803438698c50eeba516.png" "$BASE/ref-programs/community.png"

# ---- Extra news/blog photos ----
N="https://alkhidmat.org/backend/images/blog_images"
dl "$N/175887063068d63c6655ebb.jpeg" "$BASE/ref-news/n1.jpeg"
dl "$N/174591992668109fb635b6a.jpg"  "$BASE/ref-news/n2.jpg"
dl "$N/174263569167de82ab79ed3.jpg"  "$BASE/ref-news/n3.jpg"
dl "$N/174210885367d678b5e902e.jpeg" "$BASE/ref-news/n4.jpeg"

# ---- Gallery pool (reuse strong photos) ----
cp "$BASE/ref-hero/floods.jpg"   "$BASE/ref-gallery/g1.jpg"
cp "$BASE/ref-hero/akim.jpg"     "$BASE/ref-gallery/g2.jpg"
cp "$BASE/ref-hero/zakat.jpg"    "$BASE/ref-gallery/g3.jpg"
cp "$BASE/ref-news/n1.jpeg"      "$BASE/ref-gallery/g4.jpg"
cp "$BASE/ref-news/n2.jpg"       "$BASE/ref-gallery/g5.jpg"
cp "$BASE/ref-news/n3.jpg"       "$BASE/ref-gallery/g6.jpg"
cp "$BASE/ref-news/n4.jpeg"      "$BASE/ref-gallery/g7.jpg"
cp "$BASE/events/event-1.webp"   "$BASE/ref-gallery/g8.jpg"

echo "=== DONE ref-media ==="
find "$BASE/ref-hero" "$BASE/ref-programs" "$BASE/ref-news" "$BASE/ref-gallery" -type f | wc -l
