from pathlib import Path as P
from statistics import mean,median
import json,csv
d=P('experiments')
v=json.loads((d/'full.json').read_text())
assert len(v['results'])==10 and not v['failed']
out={};events=0
for policy in ['base','rate','housing','productivity']:
 values=[z[policy] for z in v['results'].values()]
 out[policy]={}
 for field in values[0]:
  a=[x[field] for x in values]
  diffs=[z[policy][field]-z['base'][field] for z in v['results'].values()]
  out[policy][field]=dict(min=min(a),median=median(a),max=max(a),mean=mean(a),pairedMeanDelta=mean(diffs))
 events+=sum(x['events'] for x in values)
with (d/'paired.csv').open('w') as fp:
 w=csv.writer(fp,lineterminator='\n');w.writerow(['seed','policy',*values[0].keys()])
 for seed,row in v['results'].items():
  for p,vals in row.items():w.writerow([seed,p,*vals.values()])
(d/'distribution.json').write_text(json.dumps(dict(events=events,stats=out),indent=2))
print(events,'events')
