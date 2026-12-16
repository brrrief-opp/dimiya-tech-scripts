import asyncio,json
from playwright.async_api import async_playwright
STR=json.load(open('/tmp/strip.json')); EMB=json.load(open('/tmp/embcls.json'))
JS='''([STR,EMB])=>{const S=new Set(STR),E=new Set(EMB);const rules=[];
for(const ss of document.styleSheets){try{const walk=(rs,m)=>{for(const r of rs){if(r.selectorText)rules.push([r,m]);else if(r.cssRules&&!r.name)walk(r.cssRules,r.conditionText||r.media?.mediaText||m)}};walk(ss.cssRules,'')}catch(e){}}
const tokRe=/\\.([a-zA-Z][\\w-]*)/g;
const rel=rules.filter(([r])=>{const t=[...r.selectorText.matchAll(tokRe)].map(x=>x[1]);return t.some(x=>S.has(x))});
const kept=e=>[...e.classList].filter(c=>!S.has(c));
const out=[];const seen=new Set();
for(const e of document.querySelectorAll('body *')){const cl=[...e.classList];if(!cl.some(c=>S.has(c)))continue;let k=kept(e);
if(k.length&&!k.every(c=>E.has(c)))continue;
let sel;if(k.length)sel='.'+k.join('.');else{const p=e.parentElement;const pk=kept(p);if(!pk.length||!pk.every(c=>E.has(c)))continue;sel='.'+pk.join('.')+' > '+e.tagName.toLowerCase()}
if(seen.has(sel))continue;seen.add(sel);
const spec=s=>{s=s.replace(/:where\([^)]*\)/g,'');const a=(s.match(/#[\w-]+/g)||[]).length,b=(s.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g)||[]).length,c=(s.replace(/[#.][\w-]+|\[[^\]]*\]|::?[\w-]+(\([^)]*\))?/g,' ').match(/[a-zA-Z][\w-]*/g)||[]).length;return a*10000+b*100+c};
const matched=[];rel.forEach(([r,m],idx)=>{let best=-1;for(const part of r.selectorText.split(',')){if(![...part.matchAll(tokRe)].some(x=>S.has(x[1])))continue;let ok=false;try{ok=e.matches(part)}catch(_){}if(ok)best=Math.max(best,spec(part))}if(best>=0)matched.push([best,idx,r,m])});
matched.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
const decl={};for(const [sp,idx,r,m] of matched){const key=m||'';decl[key]=decl[key]||{};for(let i=0;i<r.style.length;i++){const p=r.style[i];decl[key][p]=r.style.getPropertyValue(p)+(r.style.getPropertyPriority(p)?' !important':'')}}
out.push([sel,decl])}return out}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(viewport={'width':1920,'height':945})
        await pg.goto('http://localhost:8765/index.html',wait_until='networkidle')
        r=await pg.evaluate(JS,[STR,EMB])
        css=[]
        for sel,d in r:
            for m,dd in d.items():
                dd={k:v for k,v in dd.items() if not k.startswith('--')}
                if not dd: continue
                body=';'.join(f'{k}:{v}' for k,v in dd.items())
                css.append((f'@media {m}{{{sel}{{{body}}}}}' if m else f'{sel}{{{body}}}'))
        open('/tmp/stripped.css','w').write('\n'.join(css)); print(len(r),len(css))
        await b.close()
asyncio.run(main())
