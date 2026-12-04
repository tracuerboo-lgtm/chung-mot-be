#!/usr/bin/env python3
"""Dựng bản chơi thử 1 file (không cần server): python3 demo/build-demo.py <file ra>"""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
pub = root / 'public'
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'chung-mot-be-demo.html')
mode = sys.argv[2] if len(sys.argv) > 2 else ''
public = mode == 'public'   # bản công khai (GitHub Pages) nối Firebase
online = mode in ('online', 'public')
shim = 'online-shim.js' if online else 'demo-shim.js'
title = 'Chung Một Bé Online' if online else 'Chung Một Bé'
FB = {'apiKey': 'AIzaSyCHBHRbdyY7lIuH5M2UdwyvXyWz8Azae54', 'authDomain': 'chung-mot-be.firebaseapp.com', 'projectId': 'chung-mot-be', 'storageBucket': 'chung-mot-be.firebasestorage.app', 'messagingSenderId': '123851970484', 'appId': '1:123851970484:web:a5a8af26a49085e0e944e1'}
read = lambda p: p.read_text(encoding='utf8')
html = read(pub / 'index.html')
fonts = re.search(r'<link href="(https://fonts\.googleapis\.com[^"]+)" rel="stylesheet">', html).group(1)
body = html[html.index('<svg width="0"'):html.index('<script src=')]
css = ''.join(read(pub / f) for f in ('pet.css', 'style.css', 'scene.css', 'ui2.css', 'book.css', 'games.css'))
order = [pub / 'icons.js', pub / 'avatars.js', pub / 'music.js', pub / 'catalog.js', pub / 'core.js', root / 'demo' / shim, pub / 'i18n.js', pub / 'lang-en.js', pub / 'lang-zh.js', pub / 'lang-ko.js', pub / 'lang-ja.js', pub / 'lang-th.js', pub / 'push.js', pub / 'pets.js', pub / 'wear2.js', pub / 'wear3.js', pub / 'wear4.js', pub / 'realart.js', pub / 'decor.js', pub / 'bathfx.js', pub / 'stage.js', pub / 'throw.js', pub / 'ads.js', pub / 'poop.js', pub / 'album.js', pub / 'fishtank.js', pub / 'shop.js', pub / 'games.js', pub / 'kbd.js', pub / 'recover.js', pub / 'unlock.js', pub / 'twin.js', pub / 'app.js', pub / 'scenes.js', pub / 'book.js']
if public:
    import json
    order.insert(order.index(root / 'demo' / shim), root / 'demo' / 'firebase-shim.js')
js = ''.join(f'<script>\n{read(p)}\n</script>\n' for p in order)
if mode == 'online':   # chỉ bản artifact thử quảng cáo thưởng (bản chính thức chưa bật)
    js = '<script>window.ADS_ENABLED = 1; window.ADS_VIDEOS = ["ads/ad1.mp4", "ads/ad2.mp4", "ads/ad3.mp4", "ads/ad4.mp4", "ads/ad5.mp4"];</script>\n' + js
if public:
    cfg = json.loads((root / 'worker' / 'config.json').read_text(encoding='utf8'))
    js = f'<script>window.PETDUO_FIREBASE = {json.dumps(FB)}; window.PETDUO_PUSH_API = {json.dumps(cfg["api"])}; window.PETDUO_VAPID = {json.dumps(cfg["vapid"])};</script>\n' + js
    import shutil
    for f in ('sw.js', 'manifest.webmanifest'): shutil.copyfile(pub / f, out.parent / f)
if public:
    import time
    stamp = format(int(time.time()), 'x')
    js = ('<script>window.__BUILD = "%s"; (function () { if (!/^https?:/.test(location.protocol)) return;\n'
          '  fetch("version.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (v) {\n'
          '    if (v && v.build && v.build !== window.__BUILD) { try { if (sessionStorage.getItem("petduo.rl") === v.build) return; sessionStorage.setItem("petduo.rl", v.build); } catch (e) {} location.reload(); }\n'
          '  }).catch(function () {}); })();</script>\n') % stamp + js
    (out.parent / 'version.json').write_text('{"build":"%s"}\n' % stamp, encoding='utf8')
if public:
    # trang đầy đủ (không có bộ khung của artifact): cần doctype + viewport để điện thoại hiển thị đúng cỡ
    out.write_text(f'<!doctype html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="theme-color" content="#fff2dc">\n<title>{title}</title>\n<meta name="description" content="Hai người, một bé thú cưng, mỗi người giữ một nửa việc chăm. Bé lớn lên theo cách hai bạn chăm.">\n<link rel="icon" type="image/png" href="favicon.png">\n<link rel="manifest" href="manifest.webmanifest">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta property="og:type" content="website">\n<meta property="og:title" content="Chung Một Bé">\n<meta property="og:description" content="Hai người, một bé thú cưng, mỗi người giữ một nửa việc chăm. Bé lớn lên theo cách hai bạn chăm.">\n<meta property="og:image" content="https://tracuerboo-lgtm.github.io/chung-mot-be/og3.png">\n<meta property="og:image:width" content="512">\n<meta property="og:image:height" content="512">\n<meta name="twitter:card" content="summary">\n<meta name="twitter:image" content="https://tracuerboo-lgtm.github.io/chung-mot-be/og3.png">\n<link rel="stylesheet" href="{fonts}">\n<style>\n{css}\n[hidden]{{display:none!important}}\n</style>\n</head>\n<body>\n{body}\n{js}\n</body>\n</html>\n', encoding='utf8')
else:
    out.write_text(f'<title>{title}</title>\n<link rel="stylesheet" href="{fonts}">\n<style>\n{css}\n</style>\n{body}\n{js}', encoding='utf8')
print(out, round(out.stat().st_size / 1024), 'KB')
