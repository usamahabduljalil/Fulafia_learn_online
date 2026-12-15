"""Offline research analysis. No network calls; never fabricates participant data.

Usage: python research/analyze.py --exports research/data --labels labels.csv --output research/results
Labels CSV: participant_id,session_id,window_id,observer,label
Observers: A,B; optional adjudication row observer=consensus. Labels: on-task,off-task,uncertain.
"""
import argparse
import csv
import hashlib
import json
import math
import random
from collections import Counter, defaultdict
from pathlib import Path

KEY = ("participant_id", "session_id", "window_id")
VALID = {"on-task", "off-task", "uncertain"}

def divide(a, b):
    return a / b if b else None

def classification(pairs):
    c = Counter((truth, predicted) for truth, predicted in pairs)
    tp, tn, fp, fn = c[(1,1)], c[(0,0)], c[(0,1)], c[(1,0)]
    sensitivity, specificity = divide(tp,tp+fn), divide(tn,tn+fp)
    return {"n":len(pairs), "tp":tp, "tn":tn, "fp":fp, "fn":fn,
            "accuracy":divide(tp+tn,len(pairs)), "precision":divide(tp,tp+fp),
            "recall":sensitivity, "f1":divide(2*tp,2*tp+fp+fn),
            "balanced_accuracy":(sensitivity+specificity)/2 if sensitivity is not None and specificity is not None else None}

def agreement(pairs):
    if not pairs: return {"n":0,"agreement":None,"kappa":None}
    n=len(pairs); observed=sum(a==b for a,b in pairs)/n
    a,b=Counter(x for x,_ in pairs),Counter(y for _,y in pairs)
    expected=sum(a[k]*b[k] for k in VALID)/(n*n)
    return {"n":n,"agreement":observed,"kappa":divide(observed-expected,1-expected)}

def word_error_rate(reference, hypothesis):
    # Unicode alphanumeric words; lower case, punctuation removed equally on both sides.
    import re
    ref=re.findall(r"\w+",reference.lower()); hyp=re.findall(r"\w+",hypothesis.lower())
    row=list(range(len(hyp)+1))
    for i,a in enumerate(ref,1):
        nxt=[i]
        for j,b in enumerate(hyp,1): nxt.append(min(nxt[-1]+1,row[j]+1,row[j-1]+(a!=b)))
        row=nxt
    return {"reference_words":len(ref),"errors":row[-1],"wer":divide(row[-1],len(ref))}

def analyze(windows, labels, bootstrap=2000):
    indexed={}
    for w in windows:
        k=tuple(w.get(x) for x in KEY)
        if not all(k) or k in indexed: raise ValueError("Missing or duplicate window identity")
        if w.get("mode") not in {"lecture","interactive"} or w.get("condition") not in {"enabled","shadow"} or not w.get("group_id"): raise ValueError("Missing or invalid study condition")
        for score in ("attention","focus","voice","overall"):
            v=w.get(score)
            if v is not None and (isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not 0<=v<=100): raise ValueError("Invalid score: "+score)
        indexed[k]=w
    annotations=defaultdict(dict)
    for l in labels:
        k=tuple(l[x] for x in KEY); observer=l["observer"]
        if k not in indexed: raise ValueError("Label references unknown window")
        if l["label"] not in VALID or observer not in {"A","B","consensus"}: raise ValueError("Invalid annotation")
        if observer in annotations[k]: raise ValueError("Duplicate observer annotation")
        annotations[k][observer]=l["label"]
    matches=[]; eligible=[]; labelled=[]
    for k,w in indexed.items():
        tags=annotations[k]
        if "A" in tags and "B" in tags: matches.append((tags["A"],tags["B"]))
        # Consensus cannot manufacture independence: both original labels are mandatory.
        if not {"A","B"} <= tags.keys(): continue
        label=tags["A"] if tags["A"]==tags["B"] else tags.get("consensus","uncertain")
        if label=="uncertain": continue
        truth=int(label=="off-task"); labelled.append((w,truth))
        if any(w.get(s) is None for s in ("attention","focus","overall")): continue
        if w["mode"]=="interactive" and w.get("voice") is None: continue
        eligible.append((w,truth))
    results=[]
    for mode in ("lecture","interactive"):
        rows=[(w,t) for w,t in eligible if w["mode"]==mode]
        for name,field in (("full","overall"),("visual_only","attention"),("focus_only","focus")):
            pairs=[(t,int(w[field]<50)) for w,t in rows]
            result={"mode":mode,"model":name,**classification(pairs)}
            groups=sorted({w["group_id"] for w,_ in rows})
            values=[]; rng=random.Random(20261215)
            if len(groups)>=2:
                for _ in range(bootstrap):
                    sampled=rng.choices(groups,k=len(groups))
                    ps=[(t,int(w[field]<50)) for group in sampled for w,t in rows if w["group_id"]==group]
                    values.append(classification(ps)["accuracy"])
            values.sort()
            result["accuracy_cluster_ci95"]=[values[int(.025*(len(values)-1))],values[int(.975*(len(values)-1))]] if values else None
            result["clusters"]=len(groups); results.append(result)
    per_participant=[]
    for pid in sorted({w["participant_id"] for w,_ in eligible}):
        for mode in ("lecture","interactive"):
            rows=[(w,t) for w,t in eligible if w["participant_id"]==pid and w["mode"]==mode]
            for name,field in (("full","overall"),("visual_only","attention"),("focus_only","focus")):
                per_participant.append({"participant_id":pid,"mode":mode,"model":name,**classification([(t,int(w[field]<50)) for w,t in rows])})
    effects=[]
    for pid in sorted({w["participant_id"] for w,_ in labelled}):
        for mode in ("lecture","interactive"):
            proportions={}; group=None
            for condition in ("enabled","shadow"):
                subset=[(w,t) for w,t in labelled if w["participant_id"]==pid and w["mode"]==mode and w["condition"]==condition]
                if subset: proportions[condition]=sum(1-t for _,t in subset)/len(subset);group=subset[0][0]["group_id"]
            if len(proportions)==2:effects.append({"participant_id":pid,"group_id":group,"mode":mode,"on_task_difference":proportions["enabled"]-proportions["shadow"]})
    versions=sorted({w.get("app_version") or "unknown" for w in windows})
    if len(versions)>1: raise ValueError("Mixed app versions: analyze each frozen version separately")
    return {"status":"observational_data" if windows else "no_data", "protocol":"fulafia-pilot-1", "versions":versions,
            "coverage":{"received_windows":len(windows),"independently_labelled_windows":len(matches),"resolved_windows":len(labelled),"common_comparison_windows":len(eligible),"planned_windows":1440},
            "observer_agreement":agreement(matches),"comparisons":results,"per_participant":per_participant,"paired_feedback_effects":effects,
            "limitations":["Small exploratory pilot; four planned classroom clusters.","Scores measure observable proxies, not cognitive engagement or learning gains.","Issued events do not prove that a notification was seen.","No numerical performance claim is valid without independent labels."]}

def main():
    p=argparse.ArgumentParser();p.add_argument("--exports",type=Path,required=True);p.add_argument("--labels",type=Path,required=True);p.add_argument("--output",type=Path,required=True);args=p.parse_args()
    files=sorted(args.exports.glob("*.json"));windows=[]; provenance=[]
    for f in files:
        raw=f.read_bytes(); document=json.loads(raw)
        if document.get("schema_version")!=1:raise ValueError("Unsupported export schema")
        windows.extend(document["windows"]);provenance.append({"file":f.name,"sha256":hashlib.sha256(raw).hexdigest()})
    with args.labels.open(newline="",encoding="utf-8-sig") as f:labels=list(csv.DictReader(f))
    result=analyze(windows,labels);result["provenance"]=provenance
    result["labels_sha256"]=hashlib.sha256(args.labels.read_bytes()).hexdigest()
    args.output.mkdir(parents=True,exist_ok=True)
    (args.output/"analysis.json").write_text(json.dumps(result,indent=2,allow_nan=False),encoding="utf-8")
    rows=result["comparisons"]
    with (args.output/"comparison.csv").open("w",newline="",encoding="utf-8") as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
    print(json.dumps({"status":result["status"],"coverage":result["coverage"]}))

if __name__=="__main__":main()
