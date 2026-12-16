# Generates app/live/dark-generated.css from app/live/brand.css: every hard-coded light colour gets a dark twin under html[data-theme=dark].
# Run: python3 scripts/gen-dark-css.py app/live/brand.css > app/live/dark-generated.css  (needs: pip install tinycss2)
import tinycss2,re,sys
src=open(sys.argv[1]).read()
TEXT={'var(--accent)':'#7cc0c8','var(--accent-dark)':'#9ad0d7','#1c1a17':'#f3ede2','#2a2723':'#e6dfd3','#4d4840':'#cfc7ba','#5f5950':'#bdb5a8','#6e675d':'#aaa294','#6f665b':'#aaa294',
 '#8a8176':'#958d80','#8a8378':'#958d80','#9a9388':'#8c8478','#9d9485':'#8c8478','#2f6f78':'#7cc0c8','#245860':'#9ad0d7',
 '#a2342a':'#ef8a7e','#c0392b':'#ef8a7e','#1f7a3f':'#6fcf8f','#8a6a12':'#e0b850','#9a7410':'#e0b850','#9c7414':'#e0b850','#b8860b':'#e0b850',
 '#c2551a':'#f09a5c','#c4520f':'#f09a5c','#a4471b':'#f09a5c','#8a3b12':'#f09a5c','#5a4636':'#d2bfa9'}
BG={'#fffdf8':'#1e1b18','#f6f2ea':'#151311','#efe9dd':'#28241f','#efe8dc':'#28241f','#ece6db':'#28241f','#f1ebe0':'#28241f','#f1ece2':'#28241f','#e6dfd1':'#2c2823',
 '#e9e2d4':'#2a2622','#f3eee5':'#24211d','#f3eee6':'#24211d','#e4ddd0':'#34302a','#cfc6b6':'#4a443c','#b9b2a6':'#5a544b','#1c1a17':'#2c2823',
 '#fff4ea':'#3a2418','#fff7ef':'#33221a','#fde5d1':'#3a2418','#fdecea':'#3a1d1a','#fff8e2':'#3a3018','#f6e9c4':'#3a3018',
 'rgba(246,242,234,.94)':'rgba(21,19,17,.94)','rgba(246,242,234,.97)':'rgba(21,19,17,.97)','rgba(31,27,22,.06)':'rgba(255,255,255,.06)'}
BORDER={'var(--accent)':'#4f9aa3','var(--accent-dark)':'#4f9aa3','#e4ddd0':'#34302a','#cfc6b6':'#4a443c','#d8d0c2':'#3f3a33','#f6f1e7':'#1e1b18','#f6f2ea':'#151311','#fffdf8':'#1e1b18','#fff':'#1e1b18',
 '#2f6f78':'#4f9aa3','#f0c9a8':'#6a3d22','#f0b48a':'#6a3d22','rgba(31,27,22,.1)':'rgba(255,255,255,.1)','rgba(31,27,22,.25)':'rgba(255,255,255,.2)','rgba(28,26,23,.25)':'rgba(255,255,255,.2)'}
SHADOW={'#fffdf8':'#1e1b18','#fff':'#1e1b18','#f6f2ea':'#151311','rgba(28,26,23,.06)':'rgba(255,255,255,.07)','rgba(28,26,23,.08)':'rgba(255,255,255,.08)','#e4ddd0':'#34302a'}
SKIP=re.compile(r'ea-|rx-|founder|frame-(?!list)|band|score-|rs-tick-|sc-|streak-celebrate|hexart|rate-slider input\[type=range\]::|switch\]::after|cookie')
COL=re.compile(r'var\(--accent(?:-dark)?(?:,[^)]*)?\)|#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)')
def kind(n):
  if n in('color','fill','stroke','caret-color','-webkit-text-fill-color','text-decoration-color'):return TEXT
  if n.startswith('background'):return BG
  if 'border' in n or n.startswith('outline'):return BORDER
  if n=='box-shadow':return SHADOW
def fixedbg(decls):
  for d in decls:
    if d.lower_name.startswith('background'):
      v=tinycss2.serialize(d.value).lower()
      cs=COL.findall(v)
      if 'gradient' in v or 'var(--accent' in v or any(c.replace(' ','') not in BG for c in cs if not c.startswith('rgba')):return True
  return False
def pre(sel):
  out=[]
  for s in sel.split(','):
    s=s.strip()
    if re.match(r'html\b',s):out.append('html[data-theme=dark]'+s[4:])
    elif s.startswith(':root'):out.append('html[data-theme=dark]'+s[5:])
    else:out.append('html[data-theme=dark] '+s)
  return ','.join(out)
def walk(rs):
  o=[]
  for r in rs:
    if r.type=='qualified-rule':
      sel=tinycss2.serialize(r.prelude).strip()
      if SKIP.search(sel):continue
      decls=[d for d in tinycss2.parse_blocks_contents(r.content,skip_comments=True,skip_whitespace=True) if d.type=='declaration']
      fb=fixedbg(decls);new=[]
      for d in decls:
        M=kind(d.lower_name)
        if M is TEXT and fb:
          new.append(f"{d.name}:{tinycss2.serialize(d.value).strip()}{'!important' if d.important else ''}");continue
        if not M:continue
        v=tinycss2.serialize(d.value).strip();ch=False
        def rep(m):
          nonlocal ch
          k=m.group(0).lower().replace(' ','')
          if k.startswith('var('):k=re.sub(r',[^)]*\)',')',k)
          if k in M:ch=True;return M[k]
          return m.group(0)
        nv=COL.sub(rep,v)
        if ch:new.append(f"{d.name}:{nv}{'!important' if d.important else ''}")
      if new:o.append(pre(sel)+'{'+';'.join(new)+'}')
    elif r.type=='at-rule' and r.content and r.lower_at_keyword in('media','supports'):
      inner=walk(tinycss2.parse_rule_list(r.content,skip_comments=True,skip_whitespace=True))
      if inner:o.append('@'+r.at_keyword+' '+tinycss2.serialize(r.prelude).strip()+'{'+''.join(inner)+'}')
  return o
print('\n'.join(walk(tinycss2.parse_stylesheet(src,skip_comments=True,skip_whitespace=True))))
