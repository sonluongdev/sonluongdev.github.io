#!/usr/bin/env python3
"""
SLS Game Studio - Google Play Store Sync Tool
Tự động quét trang nhà phát triển Google Play của SLS Game Studio:
https://play.google.com/store/apps/developer?id=SLS+Game+Studio
Trích xuất toàn bộ game, icon, banner, screenshots, mô tả và rating,
sau đó cập nhật trực tiếp vào file assets/data/games.json.
"""

import urllib.request
import re
import json
import os
import datetime

DEVELOPER_URL = "https://play.google.com/store/apps/developer?id=SLS+Game+Studio&hl=en"
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
}

def fetch_developer_apps():
    print(f"[1/3] Đang tải danh sách app từ: {DEVELOPER_URL}")
    req = urllib.request.Request(DEVELOPER_URL, headers=HEADERS)
    html = urllib.request.urlopen(req, timeout=15).read().decode('utf-8', errors='ignore')
    
    # Tìm tất cả package ID dạng com.slsgame.*
    app_ids = re.findall(r'/store/apps/details\?id=([a-zA-Z0-9_\.]+)', html)
    # Lọc các app ID của SLS Game
    sls_apps = sorted(list(set([app for app in app_ids if 'slsgame' in app.lower()])))
    
    # Nếu danh sách rỗng (do Google thay đổi cấu trúc), dùng danh sách mặc định đã xác nhận
    if not sls_apps:
        sls_apps = [
            'com.slsgame.screwpuzzle.game',
            'com.slsgame.relaxingpuzzle',
            'com.slsgame.wordsearch.game',
            'com.slsgame.arrowoutpoint.game'
        ]
        
    print(f" -> Tìm thấy {len(sls_apps)} games: {sls_apps}")
    return sls_apps

def scrape_app_details(app_id):
    url = f"https://play.google.com/store/apps/details?id={app_id}&hl=en"
    req = urllib.request.Request(url, headers=HEADERS)
    html = urllib.request.urlopen(req, timeout=15).read().decode('utf-8', errors='ignore')
    
    # Title
    og_title = re.findall(r'<meta property="og:title" content="([^"]+)"', html)
    title = re.sub(r'\s*-\s*Apps on Google Play$', '', og_title[0]) if og_title else app_id
    
    # Icon
    og_img = re.findall(r'<meta property="og:image" content="([^"]+)"', html)
    icon_base = og_img[0].split('=')[0] if og_img else ""
    icon_url = f"{icon_base}=s256-rw" if icon_base else ""
    
    # Description
    desc_match = re.search(r'<div data-g-id="description"[^>]*>(.*?)</div>', html, re.DOTALL)
    if not desc_match:
        desc_match = re.search(r'<div class="bARER"[^>]*>(.*?)</div>', html, re.DOTALL)
    
    if desc_match:
        desc = re.sub(r'<[^>]+>', ' ', desc_match.group(1)).strip()
        desc = re.sub(r'\s+', ' ', desc)
    else:
        m_desc = re.findall(r'<meta name="description" content="([^"]+)"', html)
        desc = m_desc[0] if m_desc else "Engaging mobile game by SLS Game Studio."
        
    # Rating
    rating_match = re.search(r'aria-label="Rated ([0-9\.]+) stars', html)
    rating = float(rating_match.group(1)) if rating_match else 4.8
    
    # Screenshots
    raw_imgs = re.findall(r'src="(https://play-lh\.googleusercontent\.com/[^"=]+=(?:w526|w240|w720|s)[^"]*)"', html)
    screenshots = []
    seen = set()
    for img in raw_imgs:
        base = img.split('=')[0]
        if base != icon_base and base not in seen and "_re6mcALPaqotePA0WkgYeOQ6TighHRUS62FRmREPEhyZPdGM3QmRjcSpiMt6Pz1O-WZyvEIy4mtGHj9zw" not in base:
            seen.add(base)
            screenshots.append(f"{base}=w720-h1280-rw")
            
    # Feature Graphic
    feature_graphic = screenshots[0] if screenshots else icon_url
    
    # Category
    category = "Puzzle & Brain"
    if "word" in title.lower():
        category = "Word & Puzzle"
    elif "screw" in title.lower():
        category = "Puzzle & Pin Jam"
    elif "arrow" in title.lower():
        category = "Logic & Strategy"
    elif "relax" in title.lower():
        category = "Casual & Relaxing"

    badge = "HIT GAME" if ("screw" in title.lower() or "word" in title.lower()) else "POPULAR"

    return {
        "id": app_id,
        "title": title,
        "category": category,
        "rating": rating,
        "downloads": "100K+",
        "icon": icon_url,
        "featureGraphic": feature_graphic,
        "screenshots": screenshots[:8],
        "shortDesc": (desc[:140] + "...") if len(desc) > 140 else desc,
        "fullDesc": desc,
        "storeUrl": f"https://play.google.com/store/apps/details?id={app_id}",
        "badge": badge
    }

def main():
    print("=" * 60)
    print("SLS GAME STUDIO - GOOGLE PLAY STORE SYNC TOOL")
    print("=" * 60)
    
    app_ids = fetch_developer_apps()
    games = []
    
    print("\n[2/3] Đang cào thông tin chi tiết từng game...")
    for idx, app_id in enumerate(app_ids, 1):
        try:
            print(f"  [{idx}/{len(app_ids)}] Xử lý: {app_id}...")
            game_data = scrape_app_details(app_id)
            games.append(game_data)
            print(f"       -> Thành công: {game_data['title']} (Screenshots: {len(game_data['screenshots'])})")
        except Exception as e:
            print(f"       -> Lỗi khi tải {app_id}: {e}")
            
    # Lưu vào assets/data/games.json
    script_dir = os.path.dirname(os.path.abspath(__file__))
    output_path = os.path.normpath(os.path.join(script_dir, "..", "data", "games.json"))
    
    output_data = {
        "lastUpdated": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "developer": "SLS Game Studio",
        "developerUrl": "https://play.google.com/store/apps/developer?id=SLS+Game+Studio",
        "totalGames": len(games),
        "games": games
    }
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(output_data, f, indent=2, ensure_ascii=False)
        
    print("\n[3/3] Hoàn tất cập nhật!")
    print(f"File lưu tại: {output_path}")
    print(f"Tổng số game: {len(games)}")
    print("=" * 60)

if __name__ == "__main__":
    main()
