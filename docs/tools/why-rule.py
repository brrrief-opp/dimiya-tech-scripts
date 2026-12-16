import asyncio,json,sys
from playwright.async_api import async_playwright
JS='''([keys,props])=>{const res={};const rules=[];for(const ss of document.styleSheets){try{const walk=(rs,m)=>{for(const r of rs){if(r.selectorText)rules.push([r,m]);else if(r.cssRules)walk(r.cssRules,r.media?r.media.mediaText:m)}};walk(ss.cssRules,'')}catch(e){}}
for(const k of keys){const e=[...document.querySelectorAll('body *')].find(e=>[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim().startsWith(k))||(e.tagName=='text'&&e.textContent.trim().startsWith(k)));if(!e){res[k]='NF';continue}
const out=[e.tagName+'.'+(e.getAttribute('class')||'')+' < '+(e.parentElement.getAttribute('class')||'')];let x=e;for(let d=0;d<3&&x;d++,x=x.parentElement){for(const [r,m] of rules){if(m&&!matchMedia(m).matches)continue;let ok=false;try{ok=x.matches(r.selectorText)}catch(_){}if(!ok)continue;const pp=props.filter(p=>r.style.getPropertyValue(p));if(pp.length)out.push(d+' '+r.selectorText.slice(0,80)+' {'+pp.map(p=>p+':'+r.style.getPropertyValue(p)).join(';')+'}')}}res[k]=out}return res}'''
async def main():
    keys=json.loads(sys.argv[1]); props=json.loads(sys.argv[2])
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(viewport={'width':1920,'height':945})
        await pg.goto('http://localhost:8765/index.html',wait_until='networkidle')
        for y in range(0,11000,900):
            await pg.evaluate(f'window.scrollTo(0,{y})'); await pg.wait_for_timeout(80)
        r=await pg.evaluate(JS,[keys,props])
        for k,v in r.items():
            print('##',k); print('\n'.join(v) if isinstance(v,list) else v)
        await b.close()
asyncio.run(main())
