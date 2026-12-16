import json,sys,os
D=os.path.dirname(__file__); t=json.load(open(os.path.join(D,'todo.json'))); start=int(sys.argv[2]); tr=json.load(open(sys.argv[1]))
mp=os.path.join(D,'ko2en.json'); M=json.load(open(mp)) if os.path.exists(mp) else {}
for i,e in enumerate(tr): M[t[start+i]]=e
json.dump(M,open(mp,'w'),ensure_ascii=False,indent=0); print(len(M))
