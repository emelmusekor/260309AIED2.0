# 옛 report.js의 차례를 뽑아 docs/assets/data/books.js를 만든다.
# 사용: python tools/build_books.py  (옛 report.js가 없으면 books.js의 차례를 그대로 둔다)
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')
TEXT = 'D:/claude_tmp/aied2/text'

BOOKS = [
    dict(key='report', old='ko/report.js', asset='main-ko', lang='ko',
         title='AI기본사회, 교육의 대전환: AI교육 2.0 미래를 설계하다',
         by='한선관, 천종필, 류미영'),
    dict(key='report-en', old='report.js', asset='main-en', lang='en', spread=True,
         title='Designing the Future of AI Education 2.0',
         by='한선관, 천종필, 류미영'),
    dict(key='elementary', old='reports/elementary-main/report.js', asset='elementary-main', lang='ko',
         title='생성형 AI, 교실 속 협력 파트너 초등편',
         by='한선관, 류미영, 임새이, 김지현, 서지인'),
    dict(key='secondary', old='reports/secondary-main/report.js', asset='secondary-main', lang='ko',
         title='생성형 AI, 교실 속 협력 파트너 중등편',
         by='한선관, 이문주, 송동주'),
]

def page_range(r):
    nums = [int(n) for n in re.findall(r'\d+', r)]
    return nums[0]

def load_old(path):
    s = open(path, encoding='utf-8').read()
    d = json.loads(s[s.index('{'):s.rindex('}') + 1])
    toc = []
    for sec in d['sections']:
        items = [[it['title'], page_range(it['range'])] for it in sec['items']]
        toc.append([sec['title'], items[0][1], items])
    return toc

def main():
    out_path = os.path.join(DOCS, 'assets/data/books.js')
    prev = {}
    if os.path.exists(out_path):
        s = open(out_path, encoding='utf-8').read()
        prev = json.loads(s[s.index('{'):s.rindex('}') + 1])
    res = {}
    for b in BOOKS:
        adir = os.path.join(DOCS, 'assets', b['asset'])
        n = len([f for f in os.listdir(os.path.join(adir, 'pages')) if f.endswith('.webp')])
        old = os.path.join(DOCS, b['old'])
        toc = load_old(old) if os.path.exists(old) else prev[b['key']]['toc']
        e = dict(title=b['title'], by=b['by'], dir='assets/' + b['asset'] + '/',
                 pdf='assets/' + b['asset'] + '/source.pdf', pages=n, lang=b['lang'], toc=toc)
        if b.get('spread'):
            e['spread'] = True
        res[b['key']] = e
    with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('window.BOOKS = ' + json.dumps(res, ensure_ascii=False, indent=1) + ';\n')
    print('ok', {k: (v['pages'], len(v['toc'])) for k, v in res.items()})

main()
