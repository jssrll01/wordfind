import re,json,glob,random,collections
dic={l.split('/')[0].strip() for l in open('/usr/share/hunspell/en_US.dic',errors='ignore')}
dic={w for w in dic if re.fullmatch('[a-z]{3,7}',w)}
bad=set("ass sex tit cum fag damn hell shit fuck piss cock dick slut whore porn rape anal anus nazi slave crap bitch boob penis semen kill suicide dyke homo nude turd arse twat wank jerk sexy drug rum gin".split())
dic-=bad
dic-=set("dat tad csc sec int init eng doc adv coda arg args cont env lib var src str obj def del ref param config pid tty gid uid ans ado cod hyp sly lat lit yet etc api app cpu url xml sql tar zip gnu mac ref info non pro con sub div ascii nil pre alt dir bin tmp esp ibid circ fid ind ort enc rout ole".split())-{"yet","lit","sly","app","zip","tar","info","pro","bin","sub"}
freq=collections.Counter()
files=[f for p in ('/usr/share/**/*.md','/usr/share/**/*.txt','/usr/local/lib/python3*/**/*.py','/usr/local/lib/python3*/**/METADATA','/opt/npm-tools/node_modules/**/*.md','/usr/share/common-licenses/*') for f in glob.glob(p,recursive=True)]
for f in files[:30000]:
    try: freq.update(re.findall(r'\b[a-z]{3,7}\b',open(f,errors='ignore').read(200000)))
    except OSError: pass
common=[w for w,_ in freq.most_common() if w in dic][:5000]
cnt={w:collections.Counter(w) for w in common}
def subs(b): 
    c=cnt[b]; return [w for w in common if len(w)<=len(b) and not cnt[w]-c]
pool={};
for b in common:
    k=''.join(sorted(b))
    if len(b)>=4 and k not in pool:
        s=subs(b)
        if len(s)>=3: pool[k]=(b,s)
items=list(pool.values()); random.seed(7)
rank={w:i for i,w in enumerate(common)}
def size(n): return 4 if n<=60 else 5 if n<=400 else 6 if n<=1200 else 7
by={L:sorted([x for x in items if len(x[0])==L],key=lambda x:rank[x[0]]) for L in (4,5,6,7)}
levels=[];used=set()
for n in range(1,2000):
    want=size(n)
    L=min((l for l in by if any(x[0] not in used for x in by[l])),key=lambda l:abs(l-want))
    b,s=next(x for x in by[L] if x[0] not in used); used.add(b)
    target=min(3+n//150,9)
    words=[b]+[w for w in s if w!=b][:target-1]
    levels.append(' '.join(words))
json.dump(levels,open('src/data/levels.json','w'),separators=(',',':'))
json.dump(' '.join(sorted(dic)),open('src/data/words.json','w'))
print(len(files),len(common),len(items),len(levels),{l:len(v) for l,v in by.items()})
print(levels[:8],levels[500:503],levels[-3:])
