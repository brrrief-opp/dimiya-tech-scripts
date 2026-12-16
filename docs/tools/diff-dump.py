import asyncio,json
from playwright.async_api import async_playwright
JS='''()=>{const P=['fontSize','fontWeight','textTransform','letterSpacing','color','lineHeight','fontFamily','backgroundColor','borderRadius','paddingTop','paddingLeft','marginTop','display','boxShadow'];const out={};
document.querySelectorAll('body *:not(script):not(style)').forEach(e=>{const t=[...e.childNodes].filter(n=>n.nodeType==3).map(n=>n.textContent).join('').trim().replace(/\\s+/g,' ');if(t.length<3)return;const k=t.slice(0,40);if(out[k]||e.closest('nav,.nav,.mm-panel,.mmb,#nav'))return;const cs=getComputedStyle(e);const r=e.getBoundingClientRect();out[k]=P.map(p=>cs[p]).concat([Math.round(r.width),Math.round(r.height)]).join('|')});return out}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1920,'height':945})
        await pg.goto('http://localhost:8765/index.html',wait_until='networkidle')
        for y in range(0,11000,600):
            await pg.evaluate(f'window.scrollTo(0,{y})'); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(1500)
        d=await pg.evaluate(JS)
        json.dump(d,open('/home/claude/gh/dev/orig-dump.json','w'))
        print(len(d))
        await b.close()
asyncio.run(main())
