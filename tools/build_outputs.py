# 산출물 목록 자료를 만든다: python tools/build_outputs.py
# 논문·책 목록은 ../논문/한선관_연구목록.json 에서 읽고, 사이트 안에서 읽거나 쓰는 것(보고서·단행본·워크북)은 아래 FIXED 에 적는다.
import json, io, os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, "..", "..", "논문", "한선관_연구목록.json")
dst = os.path.join(here, "..", "docs", "assets", "data", "outputs.js")

GUIDE_E = "한선관, 류미영, 임새이, 김지현, 서지인"
GUIDE_S = "한선관, 이문주, 송동주"
FIXED = [
 dict(type="보고서", year="2025", title="AI기본사회, 교육의 대전환: AI교육 2.0 미래를 설계하다", authors="한선관, 천종필, 류미영",
      venue="한국인공지능교육학회 정책연구보고서", theme=["모형·프레임워크"], tier=1, img="assets/main-ko/pages/page-001.webp",
      links=[dict(t="읽기", h="read/?b=report"), dict(t="영문", h="read/?b=report-en"), dict(t="PDF", h="assets/main-ko/source.pdf")]),
 dict(type="단행본", year="2026", title="생성형 AI, 교실 속 협력 파트너 초등편", authors=GUIDE_E, venue="연두에디션",
      theme=["협력", "수업 적용"], tier=1, img="assets/elementary-main/pages/page-001.webp", links=[dict(t="읽기", h="read/?b=elementary")]),
 dict(type="단행본", year="2026", title="생성형 AI, 교실 속 협력 파트너 중등편", authors=GUIDE_S, venue="연두에디션",
      theme=["협력", "수업 적용"], tier=1, img="assets/secondary-main/pages/page-001.webp", links=[dict(t="읽기", h="read/?b=secondary")]),
 dict(type="워크북", year="2026", title="생성형 AI, 교실 속 협력 파트너 초등편 워크북", authors=GUIDE_E, venue="화면에서 써 넣고 PDF로 저장",
      theme=["협력", "수업 적용"], tier=1, img="assets/elementary-workbook/pages/page-001.webp", links=[dict(t="쓰기", h="reports/elementary-workbook/")]),
 dict(type="워크북", year="2026", title="생성형 AI, 교실 속 협력 파트너 중등편 워크북", authors=GUIDE_S, venue="화면에서 써 넣고 PDF로 저장",
      theme=["협력", "수업 적용"], tier=1, img="assets/secondary-workbook/pages/page-001.webp", links=[dict(t="쓰기", h="reports/secondary-workbook/")]),
 # 학회와 연구소 (사실 확인: 기획 폴더 밖 D:/claude_tmp/aied2/soc/학회_연구소_사실.md, 2026-12-05)
 dict(type="학회", year="", title="한국인공지능교육학회", tier=2, theme=[],
      desc="2019년 12월에 출범한 학회입니다. 2020년에 AI교육 모델을 발표했고, 2025년 정책연구로 AI교육 2.0을 내놓았습니다.",
      links=[dict(t="누리집", h="https://www.aied.or.kr/")]),
 dict(type="연구소", year="", title="인공지능교육연구소", tier=2, theme=[],
      desc="경인교육대학교의 연구소입니다. 『AI 사고를 위한 인공지능 교육』을 비롯한 인공지능 교육 도서를 펴냅니다.",
      links=[dict(t="도서 보기", h="https://sites.google.com/ginue.ac.kr/ai-books")]),
 dict(type="학술지", year="", title="인공지능연구 논문지", tier=2, theme=[],
      desc="학회가 2020년부터 펴내는 학술지입니다. 해마다 세 번 나오며, AI교육 2.0 모델 논문도 여기에 실렸습니다.",
      links=[dict(t="논문 보기", h="https://www.earticle.net/Journal/Detail/1066")]),
 dict(type="학술대회", year="", title="한국인공지능교육학회 학술대회", tier=2, theme=[],
      desc="학회 회원들이 인공지능 교육 연구를 발표하고 나누는 자리입니다.",
      links=[dict(t="발표논문", h="https://www.earticle.net/Publisher/Detail/682")]),
 dict(type="보고서", year="2020", title="인공지능교육 프레임워크 Ⅰ", tier=2, theme=[],
      desc="학회와 연구소가 함께 낸 한국형 인공지능 교육 프레임워크입니다. 초·중등 교육과정에서 운영할 인공지능 교육의 목표와 내용을 담았습니다.",
      links=[dict(t="PDF", h="http://computing.or.kr/wp-content/uploads/2020/02/AI-Education-Framework-1-for-Korea.pdf")]),
]
BAD_DOI = {"10.14352/jkaie.2016.20.5.527"}   # doi.org에 없는 번호(2026-12-05 확인). 서지 페이지로 잇는다
def norm(t): return re.sub(r"[\W_]+", "", t).lower()
out = list(FIXED); seen = {norm(o["title"]) for o in out}
skip = ("생성형ai교실속협력파트너",)
# 이전 연구(../논문/한선관_연구목록_이전.json, 1999~)에서는 인공지능 교육, 컴퓨팅 사고, SW 교육과 닿는 것만 싣는다.
# ICT 활용, 이러닝, 에이전트 같은 그 밖의 연구와 번역서는 폴더에만 둔다.
CT = "컴퓨팅 사고·SW 교육"
AI_T = {norm("의미분별법을 이용한 초등학생의 인공지능에 대한 이미지"): ["이해"], norm("초등 교사들의 인공지능에 관한 교육적 인식"): ["교사·교육과정"]}
def older():
    f = os.path.join(os.path.dirname(src), "한선관_연구목록_이전.json")
    if not os.path.exists(f): return []
    res = []
    for x in json.load(io.open(f, encoding="utf-8")):
        th = set(x.get("theme") or []); ai = re.search(r"인공지능|AI|챗GPT|Artificial Intelligence", x["title"], re.I)
        if "옮긴이" in (x.get("note") or ""): continue
        if not (ai or th & {"컴퓨팅 사고", "SW·코딩 교육"}): continue
        x = dict(x)
        x["title"] = re.sub(r"\s*\((?:그림|2 기하편)[^)]*\)|(?<=[가-힣])\d\)$", "", x["title"]).strip()
        x["theme"] = AI_T.get(norm(x["title"]), [] if ai else [CT])
        res.append(x)
    return res
# 연구진의 연구(../논문/연구진_연구목록.json): 한선관이 저자에 없는 연구진의 인공지능 교육 연구. 서지 표기를 사이트 모양으로 고친다.
def team():
    f = os.path.join(os.path.dirname(src), "연구진_연구목록.json")
    if not os.path.exists(f): return []
    res = []
    for x in json.load(io.open(f, encoding="utf-8")):
        x = dict(x); v = x.get("volume_issue_pages") or ""
        if (x.get("venue") or "").startswith("The Institute for Education and Research Gyeongin"): x["venue"] = "교육논총"
        pg = re.search(r"pp?\.\s*([\d\-]+)", v); pg = pg.group(1) if pg else ""
        m = re.search(r"(?:vol\.|Vol\.|제)\s*(\d+)권?\s*(?:no\.|No\.|제)\s*(\w+?)호?(?=\s|$)", v)
        if m: v = "%s(%s)" % (m.group(1), m.group(2)) + (", " + pg if pg else "")
        else:
            ym = re.search(r"\d{4}\.\d{2}", v); v = ", ".join(t for t in [ym.group(0) if ym else "", pg] if t)
        x["volume_issue_pages"] = v
        if (x.get("doi") or "").startswith("10.25020"): x["url"] = ""   # 교육논총 DOI는 가는 곳이 없어졌다
        if "컴퓨팅사고력" in x["title"]: x["theme"] = [CT]
        res.append(x)
    return res
for x in json.load(io.open(src, encoding="utf-8")) + older() + team():
    k = norm(x["title"])
    if k in seen or any(k.startswith(s) for s in skip): continue
    seen.add(k)
    doi = (x.get("doi") or "").replace("https://doi.org/", "").strip()
    url = ("https://doi.org/" + doi) if doi else (x.get("url") or "")
    if doi.startswith("10.25020") or doi in BAD_DOI: url = x.get("url") or ""   # 교육논총 DOI는 가는 곳이 없어져서 서지 페이지로 잇는다
    paren = r"\s*\((?!\d+\))[^)]*\)"   # 7(2) 같은 호수는 남기고 (통권 17호, 2025.12) 같은 덧말만 뺀다
    venue = re.sub(paren, "", x.get("venue") or "").strip()
    vip = re.sub(paren, "", x.get("volume_issue_pages") or "").strip().rstrip(",")
    if x.get("type") in ("논문", "학술대회") and vip: venue = (venue + " " + vip).strip()
    a = x.get("authors"); a = ", ".join(a) if isinstance(a, list) else (a or "")
    # 단계: 1 AI교육 2.0 이름으로 나온 것, 2 학회·연구소가 낸 것(../논문/학회_연구소.json), 3 연구진의 연구
    th = set(x.get("theme") or [])
    tier = 1 if doi == "10.52618/aied.2025.6.3.1" else 3
    out.append(dict(tier=tier, type=x.get("type") or "논문", year=str(x.get("year"))[:4], title=x["title"], authors=a, venue=venue,
                    theme=x.get("theme") or [],
                    links=[dict(t="원문", h=url)] if url else []))
# 첫 단은 세 칸 두 줄: 보고서·초등편·중등편 / 모델 논문·초등 워크북·중등 워크북
ORDER1 = ["AI기본사회", "생성형 AI, 교실 속 협력 파트너 초등편", "생성형 AI, 교실 속 협력 파트너 중등편", "AI 교육 2.0 모델", "생성형 AI, 교실 속 협력 파트너 초등편 워크북", "생성형 AI, 교실 속 협력 파트너 중등편 워크북"]
def k1(o):
    for i, s in reversed(list(enumerate(ORDER1))):
        if o["title"].startswith(s): return i
    return 99
ORG = [o for o in out if o["tier"] == 2]; out = [o for o in out if o["tier"] != 2]
out.sort(key=lambda o: (o["tier"], k1(o) if o["tier"] == 1 else 0, -int(o["year"]), o["title"]))
out[6:6] = ORG
io.open(dst, "w", encoding="utf-8", newline="\n").write("window.OUTPUTS = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n")
from collections import Counter
sys.stdout.reconfigure(encoding="utf-8")
print(len(out), dict(Counter(o["type"] for o in out)), dict(Counter(o["tier"] for o in out)))
