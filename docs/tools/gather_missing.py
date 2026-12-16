import json,re,sys,tinycss2
from collections import defaultdict
sys.path.insert(0,'/home/claude/tools'); import customcss as C
cssom=json.load(open('/tmp/cssom_index.json'))
dom=set(json.load(open('/tmp/jsdom.json'))['cls'])
jsonly=set(json.load(open('/tmp/jsonly.json')))
static=dom-jsonly
js=''.join(open('/home/claude/gh/js/'+f).read() for f in ['site.js','home.js','advisor.js','v2-coins.js','coin-icons.js','visuals.js','world-dots.js','v2-testimonials.js','cta-ribbons.js'])
src=set()
for m in re.findall(r'(?:className\s*=\s*|class=\\?)["\'`]([^"\'`\\]+)',js): src.update(re.findall(r'[a-zA-Z][\w-]*',m))
for m in re.findall(r'classList\.(?:add|toggle|remove)\(([^)]*)\)',js): src.update(re.findall(r'[\'"]([\w-]+)[\'"]',m))
jsc=(jsonly|src)-static
allc=static|jsc
WL={'page-guides','page-end','global-globe-label'}
REN=[('ms-why','why-section'),('ms-coin','why-coin'),('text-label','button-text'),('arrow-icon','button-icon'),('kicker-dot','section-label-dot'),('kicker','section-label'),('v2-head-mute','heading-mute'),('cases-section','testimonials-section'),('button-outline-light','is-outline'),('brand-logo','footer-logo'),('cta-dotmatrix','dotmatrix-wrap'),('tsx','testimonials-rail'),('br-desk','hide-tablet'),('ms-why-item','why-item')]
def ren(s):
    s=s.replace('.button.button-text','.button.is-text').replace('.footer h4','.footer .footer-heading')
    s=re.sub(r'\.cta\s*>\s*\.base(?![\w-])','.cta>.cta-content',s);s=re.sub(r'\.solutions-section\s*>\s*\.container(?![\w-])','.solutions-section>.container-main',s)
    for a,b in REN: s=re.sub(r'(?<![\w-])\.'+re.escape(a)+r'(?![\w-])','.'+b,s)
    return re.sub(r'\.reveal(?![\w-])','[data-reveal]',s)
EXC=re.compile(r'\.mm|#nav|\.nav[.\s:]|\.nav-|\.adv-(?!band)|advisor|\.cases|\.insights|tag-(span|b|i|p)\b|\.w-|ms-eng-list|\.solutions-section\s*>\s*\.container|\.services-background :is|button-secondary|button-white|\.t-[a-z]|\.faq|\.contact|\.blog|\.ut-|\.dmy-switch|\.case-|\.button-text\)|\.button-primary')
def norm(s):
    s=re.sub(r'\s','',s); s=re.sub(r'(?<![\d.])0\.(\d)',r'.\1',s); return re.sub(r'(?<![\d.\w])0px',r'0',s)
cur=''.join(open(f).read() for f in ['/home/claude/gh/css/home.css','/home/claude/gh/css/site.css','/home/claude/build/nav_custom_clean.css'])
have=defaultdict(set)
def decls(r): return [norm(d.lower_name+':'+tinycss2.serialize(d.value)+('!important' if d.important else '')) for d in tinycss2.parse_declaration_list(r.content,skip_whitespace=True,skip_comments=True) if d.type=='declaration']
def collect(rules,media=''):
    for r in rules:
        if r.type=='qualified-rule': have[(media,norm(tinycss2.serialize(r.prelude)))].update(decls(r))
        elif r.type=='at-rule' and r.content: collect(tinycss2.parse_rule_list(r.content,skip_whitespace=True),norm(tinycss2.serialize(r.prelude)))
collect(tinycss2.parse_stylesheet(cur,skip_whitespace=True,skip_comments=True))
def simple(sel): return all(re.fullmatch(r'\s*(\.[\w-]+)+\s*',p) for p in sel.split(','))
site=[];home=[];kfs=set()
for r in cssom:
    s=r.get('s','')
    if 'kf' in r or not s or EXC.search(s): continue
    if re.match(r'^\s*(html|body|a|abbr|audio|svg|img|\*|:root|:where|::selection|article|h[1-6]|p|b|strong|button)\b',s) and 'prefers-reduced' not in r.get('m',''): continue
    cl=set(re.findall(r'\.([a-zA-Z][\w-]*)',s))
    if not cl or not cl<=allc|WL: continue
    if simple(s) and not (cl&(jsc|WL)): continue
    sel=ren(s); media=norm(r.get('m',''))
    nd=[]
    for d in tinycss2.parse_declaration_list(r['c'],skip_whitespace=True):
        if d.type=='declaration' and norm(d.lower_name+':'+tinycss2.serialize(d.value)+('!important' if d.important else '')) not in have[(media,norm(sel))]: nd.append(d)
    nd=[d for d in nd if tinycss2.serialize(d.value).strip() not in ('','unset')]
    if not nd: continue
    body=';'.join(d.name+':'+tinycss2.serialize(d.value).strip()+(' !important' if d.important else '') for d in nd)
    rule=sel+'{'+body+'}'
    if r.get('m'): rule='@media '+r['m']+'{'+rule+'}'
    kfs.update(re.findall(r'animation(?:-name)?:\s*([a-zA-Z][\w-]*)',body))
    tgt=site if re.search(r'page-end|page-guides|footer|cta|foot-emboss|\.button|section-label|data-reveal|scroll-locked|custom-sb|sb-dragging',sel) else home
    tgt.append(C.minify(rule))
kfdef={}
for r in cssom:
    if 'kf' in r: kfdef.setdefault(r['kf'],r)
have_kf=set(re.findall(r'@keyframes\s+([\w-]+)',cur))
kadd=[k for k in kfs if k not in have_kf and k in kfdef]
print(len(site),len(home),'kf',kadd, [k for k in kfs if k not in have_kf and k not in kfdef])
json.dump({'site':site,'home':home,'kf':kadd},open('/tmp/final_add.json','w'))
