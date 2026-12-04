#!/usr/bin/env bash
set -u
BASE=/home/user/alkhidmat-khawateen/public/images
mkdir -p "$BASE"/{hero,programs,appeals,impact,featured,news,events,gallery,meta}
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

dl() { # url dest
  curl -sSL -A "$UA" -f "$1" -o "$2" && echo "OK  $2" || echo "FAIL $1";
}

# ---- Logo ----
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2022/07/AKKTP-Logo@4x-2.png" "$BASE/logo.png"

# ---- Hero sliders (current site) ----
dl "https://alkhidmatkhawateen.org/wp-content/uploads/slider/cache/f08520db5b7b8e2e0938560ab3b77135/Banner-Winter-Appeal.jpg" "$BASE/hero/hero-1.jpg"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/slider/cache/36dc5b7308e658295dff1e12d698cfca/WhatsApp-Image-2026-02-04-at-10.08.38-AM.jpg" "$BASE/hero/hero-2.jpg"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/slider/cache/a53406cd595ae5808bc252d828cfea4b/WhatsApp-Image-2024-11-15-at-11.29.39_7c3817d2.jpg" "$BASE/hero/hero-3.jpg"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/slider/cache/97dbff8d494cbe739aa24646df46ebb9/WhatsApp-Image-2024-08-21-at-09.22.47_6ea07059.jpg" "$BASE/hero/hero-4.jpg"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/slider/cache/0cf3a55ac57b9e8482c64a0c89350410/Rebuild-Gaza-with-Alkhidmat-Kawateen-Trust-Pakistan.jpg" "$BASE/hero/hero-5.jpg"

# ---- Program icons (current site) ----
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2022/07/Management-2.png" "$BASE/programs/disaster.png"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2022/07/Health-Services-2.png" "$BASE/programs/health.png"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2022/07/Education-2.png" "$BASE/programs/education.png"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2023/04/Clean-Water-2.png" "$BASE/programs/water.png"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2022/07/Orphan-Care-2.png" "$BASE/programs/orphan.png"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2022/07/Mawakhat-2.png" "$BASE/programs/microfinance.png"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2022/07/Community-Services-2.png" "$BASE/programs/community.png"

# ---- Appeals (current site) ----
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2026/10/Donation-Page-Image.jpeg" "$BASE/appeals/winter.jpg"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2023/04/Aghosh-Homes.png" "$BASE/appeals/aghosh.png"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2023/10/download.jpeg" "$BASE/appeals/palestine.jpeg"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2025/12/WhatsApp-Image-2025-12-18-at-13.15.56_876b1de2.jpg" "$BASE/appeals/aghosh-event.jpg"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2025/03/WhatsApp-Image-2025-03-13-at-04.44.12_754e1125-819x1024.jpg" "$BASE/appeals/ramadan.jpg"

# ---- Impact stat SVGs (reference site) ----
B="https://alkhidmat.org/backend/images/modules/home/area-of-working"
dl "$B/169381096864f58118b25fe.svg" "$BASE/impact/lives.svg"
dl "$B/169381080764f58077d2fab.svg" "$BASE/impact/food.svg"
dl "$B/169381077464f58056eeb41.svg" "$BASE/impact/meat.svg"
dl "$B/169381073964f58033e30d2.svg" "$BASE/impact/water.svg"
dl "$B/169381070564f580111bc66.svg" "$BASE/impact/orphans.svg"
dl "$B/169381066664f57feab775e.svg" "$BASE/impact/homes.svg"
dl "$B/169381062064f57fbc67017.svg" "$BASE/impact/hospitals.svg"
dl "$B/169381058764f57f9b58d94.svg" "$BASE/impact/ambulances.svg"
dl "$B/169381054964f57f75adae1.svg" "$BASE/impact/volunteers.svg"
dl "$B/169381046664f57f22e7856.svg" "$BASE/impact/loan.svg"
dl "$B/169381034964f57ead4942e.svg" "$BASE/impact/scholarship.svg"
dl "$B/169381011664f57dc40d3a1.svg" "$BASE/impact/schools.svg"

# ---- Featured causes (reference site) ----
F="https://alkhidmat.org/backend/images/modules/home/featured-causes"
dl "$F/17913594846ac5f9fce5a60.png" "$BASE/featured/microfinance.png"
dl "$F/17819396476a363dbf51965.png" "$BASE/featured/sadaqah.png"
dl "$F/17819410436a3643330160a.png" "$BASE/featured/zakat.png"

# ---- News / blog images (reference site) ----
N="https://alkhidmat.org/backend/images/blog_images"
dl "$N/175887063068d63c6655ebb.jpeg" "$BASE/news/news-1.jpeg"
dl "$N/174591992668109fb635b6a.jpg" "$BASE/news/news-2.jpg"
dl "$N/174263569167de82ab79ed3.jpg" "$BASE/news/news-3.jpg"
dl "$N/174210885367d678b5e902e.jpeg" "$BASE/news/news-4.jpeg"

# ---- Event image (reference site) ----
dl "https://alkhidmat.org/backend/images/events/169165510464d49bc00b243.webp" "$BASE/events/event-1.webp"
dl "https://alkhidmatkhawateen.org/wp-content/uploads/2025/12/WhatsApp-Image-2025-12-18-at-13.15.56_876b1de2.jpg" "$BASE/events/event-2.jpg"

# ---- Gallery (reuse heroes + appeals) ----
cp "$BASE/hero/hero-1.jpg" "$BASE/gallery/g1.jpg"
cp "$BASE/hero/hero-2.jpg" "$BASE/gallery/g2.jpg"
cp "$BASE/hero/hero-3.jpg" "$BASE/gallery/g3.jpg"
cp "$BASE/appeals/winter.jpg" "$BASE/gallery/g4.jpg"
cp "$BASE/appeals/aghosh.png" "$BASE/gallery/g5.jpg"
cp "$BASE/appeals/palestine.jpeg" "$BASE/gallery/g6.jpg"
cp "$BASE/hero/hero-4.jpg" "$BASE/gallery/g7.jpg"
cp "$BASE/hero/hero-5.jpg" "$BASE/gallery/g8.jpg"
cp "$BASE/news/news-1.jpeg" "$BASE/gallery/g9.jpg"

echo "=== DONE ==="
find "$BASE" -type f | wc -l
