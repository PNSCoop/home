import json, sys, os
D = os.path.dirname(os.path.abspath(__file__))
todo = json.load(open(os.path.join(D, 'todo_js.json'), encoding='utf-8'))
p = os.path.join(D, 'js2en.json'); J = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
tr = json.load(open(sys.argv[1], encoding='utf-8')); st = int(sys.argv[2])
items = tr.items() if isinstance(tr, dict) else ((st + i, t) for i, t in enumerate(tr))
n = 0
for i, t in items: J[todo[int(i)]] = t; n += 1
json.dump(J, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=0); print(len(J), 'added', n)
