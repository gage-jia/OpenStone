"""Train once offline, with disjoint groups of whole games. No app telemetry."""
import os
for k in ('VECLIB_MAXIMUM_THREADS','OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[k]='1'
import sys,json
from pathlib import Path
import numpy as np
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import log_loss,roc_auc_score

root=Path(__file__).resolve().parent
rows=np.concatenate([np.loadtxt(f,delimiter=',',dtype='float32',ndmin=2) for f in sys.argv[1:]])
assert rows.shape[1]==52 and np.all(np.isfinite(rows))
ids=rows[:,0].astype(int)
games=np.unique(ids)
np.random.default_rng(3059).shuffle(games)
groups=np.split(games,[int(.8*len(games)),int(.9*len(games))])
train,val,test=[np.isin(ids,g) for g in groups]
y=rows[:,1].astype(int)
x=rows[:,2:].copy()
mean=x[train].mean(0,dtype='float64')
inv=1/np.maximum(x[train].std(0,dtype='float64'),.25)
x=np.clip((x-mean)*inv,-5,5)
model=MLPClassifier(hidden_layer_sizes=(32,12),activation='relu',solver='adam',batch_size=512,
    alpha=.19,learning_rate_init=.002,random_state=105)
best=np.inf
train_x,train_y=x[train],y[train]
print('games',len(games),'positions',len(rows),'groups',[len(g) for g in groups],flush=True)
def fine(a):
    return np.round(a,7).tolist()
for epoch in range(26):
    model.partial_fit(train_x,train_y,classes=[0,1])
    prob=model.predict_proba(x[val])[:,1]
    loss=log_loss(y[val],prob)
    print('epoch',epoch+1,'validation loss',round(loss,6),flush=True)
    if loss<best:
        best=loss
        weights=dict(mean=fine(mean),inv=fine(inv),layers=[
            dict(w=fine(w.T),b=fine(b)) for w,b in zip(model.coefs_,model.intercepts_)])
        at=epoch+1
    elif epoch+1-at>=7:
        break
def write(name,params):
    (root/name).write_text(json.dumps(params,allow_nan=False,separators=(',',':'))+'\n')
write('weights.json',weights)
out=x[test]
for i,l in enumerate(weights['layers']):
    out=out@np.array(l['w']).T+np.array(l['b'])
    if i!=len(weights['layers'])-1:out=np.maximum(out,0)
prob=1/(1+np.exp(-out[:,0]))
result=dict(games=len(games),positions=len(rows),split=[dict(games=len(g),positions=int(np.isin(ids,g).sum())) for g in groups],
    epoch=at,logLoss=float(log_loss(y[test],prob)),accuracy=float(((prob>.5)==y[test]).mean()),
    auc=float(roc_auc_score(y[test],prob)),baseline=float(y[test].mean()))
print(result)
write('metrics.json',result)
write('fixture.json',dict(inputs=rows[test][:5,2:].tolist(),logits=out[:5,0].tolist()))
