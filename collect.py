#!/usr/bin/env python3
"""Collect official public YouTube embed IDs via the Liveam episode selectors.
No media is downloaded. Run in a folder containing zvazheni-s5.js.
"""
import argparse, json, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = Path(__file__).resolve().parent
SOURCE = BASE / 'zvazheni-s5.js'
START, END = '/*DATA_START*/', '/*DATA_END*/'
ID_RE = re.compile(r'(?:youtube(?:-nocookie)?\.com/embed/|youtu\.be/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)')
PART_RE = re.compile(r'^(?:Часть|Частина)\s+(\d+)$', re.I)

def read_embed(page, previous=None):
    def visible_id():
        for src in page.locator('iframe').evaluate_all(
              '(els)=>els.filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).map(e=>e.src)'):
            m=ID_RE.search(src)
            if m and m.group(1)!=previous:
                return m.group(1)
        return None
    for _ in range(40):
        val=visible_id()
        if val: return val
        page.wait_for_timeout(250)
    raise RuntimeError('No new visible YouTube embed')

def collect(page, ep):
    page.goto(ep['page'], wait_until='domcontentloaded', timeout=60000)
    page.get_by_role('heading',level=1).wait_for(timeout=20000)
    first=read_embed(page)
    if first != ep['parts'][0]['id']:
        raise RuntimeError(f'Unexpected first ID {first}; expected {ep["parts"][0]["id"]}')
    labels=page.get_by_text(PART_RE).all_text_contents()
    nums=sorted(set(int(PART_RE.fullmatch(x.strip()).group(1)) for x in labels if PART_RE.fullmatch(x.strip())))
    if len(nums)<2 or nums != list(range(1,len(nums)+1)):
        raise RuntimeError(f'Part selectors incomplete: {nums}')
    parts=[{'part':1,'id':first}]
    for n in nums[1:]:
        selector=page.get_by_text(re.compile(r'^(?:Часть|Частина)\s+'+str(n)+r'$'),exact=True)
        matches=selector.all()
        visible=[m for m in matches if m.is_visible()]
        if not visible: raise RuntimeError(f'Part {n} not visible')
        visible[0].click(timeout=10000)
        vid=read_embed(page,parts[-1]['id'])
        if vid in [x['id'] for x in parts]:
            raise RuntimeError(f'Duplicate ID: {vid}')
        parts.append({'part':n,'id':vid})
    return parts

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--headless',action='store_true',help='Run without a visible browser')
    ap.add_argument('--episode',type=int,choices=range(1,19),help='Collect only one episode, for testing')
    args=ap.parse_args()
    text=SOURCE.read_text(encoding='utf-8')
    head, rest=text.split(START,1)
    raw, tail=rest.split(END,1)
    episodes=json.loads(raw)
    out=BASE/'zvazheni-s5-full.js'
    if out.exists():
        prev=out.read_text(encoding='utf-8').split(START,1)[1].split(END,1)[0]
        old={x['episode']:x for x in json.loads(prev) if x['complete']}
        episodes=[old.get(x['episode'],x) for x in episodes]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=args.headless)
        page=browser.new_page(viewport={'width':1400,'height':900})
        for ep in episodes:
            if args.episode and ep['episode']!=args.episode: continue
            if ep['complete']: continue
            try:
                ep['parts']=collect(page,ep)
                ep['complete']=True
                print(f'OK {ep["episode"]:02d}: {len(ep["parts"])} parts',flush=True)
            except Exception as exc:
                print(f'FAIL {ep["episode"]:02d}: {exc}',file=sys.stderr,flush=True)
        browser.close()
    out.write_text(head+START+json.dumps(episodes,ensure_ascii=False,separators=(',',':'))+END+tail,encoding='utf-8')
    completed=sum(x['complete'] for x in episodes)
    print(f'{completed}/18 complete. Output: {out}')
    return 0 if completed==18 or args.episode and any(x['complete'] and x['episode']==args.episode for x in episodes) else 1

if __name__=='__main__': sys.exit(main())
