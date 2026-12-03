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
FB = {'apiKey': 'AIzaSyDDbNq9to-pEiF-OCx587IAA_up4U74F-I', 'authDomain': 'go-hat-or-go-home.firebaseapp.com', 'projectId': 'go-hat-or-go-home', 'storageBucket': 'go-hat-or-go-home.firebasestorage.app', 'messagingSenderId': '639241676647', 'appId': '1:639241676647:web:dbb305b34fc0a503faf1c2'}
read = lambda p: p.read_text(encoding='utf8')
html = read(pub / 'index.html')
fonts = re.search(r'<link href="(https://fonts\.googleapis\.com[^"]+)" rel="stylesheet">', html).group(1)
body = html[html.index('<svg width="0"'):html.index('<script src=')]
css = ''.join(read(pub / f) for f in ('pet.css', 'style.css', 'scene.css', 'ui2.css', 'book.css', 'games.css'))
order = [pub / 'icons.js', pub / 'avatars.js', pub / 'music.js', pub / 'catalog.js', pub / 'core.js', root / 'demo' / shim, pub / 'pets.js', pub / 'decor.js', pub / 'stage.js', pub / 'shop.js', pub / 'games.js', pub / 'app.js', pub / 'scenes.js', pub / 'book.js']
if public:
    import json
    order.insert(order.index(root / 'demo' / shim), root / 'demo' / 'firebase-shim.js')
js = ''.join(f'<script>\n{read(p)}\n</script>\n' for p in order)
if public:
    js = f'<script>window.PETDUO_FIREBASE = {json.dumps(FB)};</script>\n' + js
out.write_text(f'<title>{title}</title>\n<link rel="stylesheet" href="{fonts}">\n<style>\n{css}\n</style>\n{body}\n{js}', encoding='utf8')
print(out, round(out.stat().st_size / 1024), 'KB')
