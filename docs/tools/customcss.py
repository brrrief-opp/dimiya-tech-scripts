import re,json
STATE=re.compile(r'::|:before|:after|:hover|:focus|:active|:not\(|:has\(|:nth-|:first-|:last-|:only-|:empty|:checked|:disabled|:placeholder|\.is-|\.has-|\[aria-|\[data-|\[hidden|\.js-|^html|\bhtml\.|\bbody\.|\.w--')
STD_MEDIA={'','(max-width: 991px)','(max-width: 767px)','(max-width: 479px)','screen and (max-width: 991px)','screen and (max-width: 767px)','screen and (max-width: 479px)'}
def classes_in(sel): return set(re.findall(r'\.([\w-]+)',sel))
def rename_sel(sel,ren):
    def rep(m):
        c=m.group(1)
        if c in ren:
            r=ren[c]
            if r is None: return ''
            if isinstance(r,list): return ''.join('.'+x for x in r)
            if callable(r): return m.group(0)
            if r.startswith('['): return r
            return '.'+r
        return m.group(0)
    s=re.sub(r'\.([\w-]+)',rep,sel)
    # fix empty compounds
    parts=[p.strip() for p in s.split(',')]
    good=[]
    for p in parts:
        if re.search(r'(^|[\s>+~])(:|$)',p) or p=='' : continue
        good.append(p)
    return ', '.join(good)
def select(cssom,section_classes,ren,extra_prefixes=(),ids=(),include_all_for=()):
    out={}; kfs=set(); used_kf=set()
    for r in cssom:
        if 'kf' in r: continue
        sel=r['s']; media=r['m']
        parts=[p.strip() for p in sel.split(',')]
        keep=[]
        for p in parts:
            if re.search(r'\.w-[a-z]',p) or '.container' in re.findall(r'\.[\w-]+',p) or re.search(r'\.container\b',p): continue
            cl=classes_in(p); idl=set(re.findall(r'#([\w-]+)',p))
            rel=(cl & section_classes) or any(c.startswith(extra_prefixes) for c in cl if extra_prefixes) or (idl & set(ids))
            if not rel: continue
            # every class of the selector must be known in section or extra/state classes
            unknown=[c for c in cl if c not in section_classes and not c.startswith(('is-','has-','js-','w--')) and not (extra_prefixes and c.startswith(extra_prefixes)) and c not in ren]
            if unknown and not any(c in include_all_for for c in cl): continue
            custom = bool(STATE.search(p)) or (media not in STD_MEDIA) or (extra_prefixes and any(c.startswith(extra_prefixes) for c in cl)) or (idl & set(ids)) or any(c in include_all_for for c in cl)
            if custom: keep.append(p)
        if not keep: continue
        ns=rename_sel(', '.join(keep),ren)
        if not ns: continue
        body=r['c']
        for m in re.findall(r'animation(?:-name)?:\s*([^;]+)',body):
            for tok in re.split(r'[\s,]+',m):
                used_kf.add(tok)
        out.setdefault(media,[]).append(ns+'{'+body+'}')
    kf=[r['c'] for r in cssom if 'kf' in r and r['kf'] in used_kf]
    seen=set(); kf=[k for k in kf if not (k in seen or seen.add(k))]
    css=''.join(kf)
    for m,rules in out.items():
        # dedupe identical
        seen=set(); rules=[x for x in rules if not (x in seen or seen.add(x))]
        css+= (('@media '+m+'{'+''.join(rules)+'}') if m else ''.join(rules))
    return css

def tokren(sel,ren):
    def rep(m):
        c=m.group(1)
        r=ren.get(c)
        if isinstance(r,str) and not r.startswith('['): return '.'+r
        return m.group(0)
    return re.sub(r'\.([\w-]+)',rep,sel)
def gather(cssom,match_classes=(),match_prefixes=(),match_ids=(),scope_classes=(),scope='',ren=None):
    """A: rules whose selector touches match_classes/prefixes/ids -> renamed with ren (token renames only).
       B: rules touching scope_classes (and not A) -> prefixed with scope."""
    ren=ren or {}
    out={}; used_kf=set()
    for r in cssom:
        if 'kf' in r: continue
        keepA=[];keepB=[]
        for p in [x.strip() for x in r['s'].split(',')]:
            if re.search(r'\.w-[a-z]',p): continue
            cl=classes_in(p); ids=set(re.findall(r'#([\w-]+)',p))
            if (cl & set(match_classes)) or any(c.startswith(tuple(match_prefixes)) for c in cl if match_prefixes) or (ids & set(match_ids)):
                keepA.append(tokren(p,ren))
            elif cl & set(scope_classes):
                if p.startswith(('html','body',':root')):
                    keepB.append(p)
                else: keepB.append(scope+' '+p)
        sel=', '.join(keepA+keepB)
        if not sel: continue
        for m in re.findall(r'animation(?:-name)?:\s*([^;]+)',r['c']):
            for tok in re.split(r'[\s,]+',m): used_kf.add(tok)
        out.setdefault(r['m'],[]).append(sel+'{'+r['c']+'}')
    kf={}
    for r in cssom:
        if 'kf' in r and r['kf'] in used_kf: kf[r['kf']]=r['c']
    css=''.join(kf.values())
    for m,rules in out.items():
        seen=set(); rules=[x for x in rules if not (x in seen or seen.add(x))]
        css+=('@media '+m+'{'+''.join(rules)+'}') if m else ''.join(rules)
    return css
def minify(css):
    css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
    css=re.sub(r'\s+',' ',css)
    css=re.sub(r"\s*([{};,>])\s*",r"\1",css); css=re.sub(r":\s+",":",css)
    css=css.replace(';}','}')
    return css
