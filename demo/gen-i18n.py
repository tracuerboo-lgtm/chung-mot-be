# Sinh public/lang-*.js từ bản dịch máy đã lưu ở /tmp/i18n/out (khóa = câu tiếng Việt)
import json
N={'en':('English','🇬🇧'),'zh-CN':('中文','🇨🇳'),'ko':('한국어','🇰🇷'),'ja':('日本語','🇯🇵'),'th':('ไทย','🇹🇭')}
import re
nm=re.search(r'const NAMES = \{(.*?)\};',open('public/book.js').read(),re.S).group(1)
DROP=set(re.findall(r"'([^']+)'",nm))|{'Chung Một Bé'}
keys=json.load(open('/tmp/i18n/keys.json'))+json.load(open('/tmp/i18n/extra.json'))
for c,(n,f) in N.items():
    d=json.load(open('/tmp/i18n/out/%s.json'%c)); d.update(json.load(open('/tmp/i18n/out/x_%s.json'%c)))
    try: d.update(json.load(open('/tmp/i18n/out/fix_%s.json'%c)))
    except FileNotFoundError: pass
    d={k:d[k] for k in keys+['Ngôn ngữ','Chọn ngôn ngữ'] if k in d and d[k]!=k and k not in DROP}
    open('public/lang-%s.js'%c.split('-')[0],'w').write("I18N.add(%s,%s,%s);\n"%(json.dumps(c.split('-')[0]),json.dumps({'name':n,'short':f},ensure_ascii=False),json.dumps(d,ensure_ascii=False,indent=0)))
