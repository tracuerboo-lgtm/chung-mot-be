# Sinh public/lang-*.js từ bản dịch máy đã lưu ở /tmp/i18n/out (khóa = câu tiếng Việt)
import json
N={'en':('English','🇬🇧'),'zh-CN':('中文','🇨🇳'),'ko':('한국어','🇰🇷'),'ja':('日本語','🇯🇵'),'th':('ไทย','🇹🇭')}
import re
nm=re.search(r'const NAMES = \{(.*?)\};',open('public/book.js').read(),re.S).group(1)
DROP=set(re.findall(r"'([^']+)'",nm))|{'Chung Một Bé'}
keys=json.load(open('/tmp/i18n/keys_all.json'))
for c,(n,f) in N.items():
    d=json.load(open('/tmp/i18n/out/all_%s.json'%c))
    try: d.update(json.load(open('/tmp/i18n/out/fix_%s.json'%c)))
    except FileNotFoundError: pass
    d={k:d[k] for k in list(dict.fromkeys(keys+list(d)+['Ngôn ngữ','Chọn ngôn ngữ'])) if k in d and d[k]!=k and k not in DROP}
    try: d.update(json.load(open('/tmp/i18n/out/fix_%s.json'%c)))
    except FileNotFoundError: pass
    try: fx=json.load(open('/tmp/i18n/out/fix_%s.json'%c))
    except FileNotFoundError: fx={}
    EM=r'[\U0001F000-\U0001FAFF\u2190-\u27BF\u2B00-\u2BFF\uFE0F\u200d]+'
    for k in list(d):   # khóa có emoji đầu/cuối: ưu tiên bản dịch tay của khóa đã bỏ emoji
        m=re.match(r'^(%s\s*)?(.*?)(\s*%s)?$'%(EM,EM),k,re.S)
        if m and (m.group(1) or m.group(3)) and m.group(2) in fx and k not in fx:
            d[k]=(m.group(1) or '')+fx[m.group(2)]+(m.group(3) or '')
    open('public/lang-%s.js'%c.split('-')[0],'w').write("I18N.add(%s,%s,%s);\n"%(json.dumps(c.split('-')[0]),json.dumps({'name':n,'short':f},ensure_ascii=False),json.dumps(d,ensure_ascii=False,indent=0)))
