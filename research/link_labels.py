"""Link independently timed observations to app windows without showing predictions.

Use only when clocks were synchronised. A unique observation interval must cover
at least 80% of a window; otherwise refuse automatic alignment. Retain originals.
"""
import argparse
import csv
import json
from datetime import datetime
from pathlib import Path

def timestamp(s):
    value=datetime.fromisoformat(s.replace('Z','+00:00'))
    if value.tzinfo is None: raise ValueError('UTC/offset timestamps required')
    return value.timestamp()

def link(windows,observations):
    rows=[]; unmatched=[]
    for o in observations:
        start,end=timestamp(o['observed_start_utc']),timestamp(o['observed_end_utc'])
        if end<=start: raise ValueError('Invalid observation interval')
        candidates=[]
        for w in windows:
            if o['participant_id']!=w['participant_id'] or o['session_id']!=w['session_id']: continue
            a,b=timestamp(w['window_started_at']),timestamp(w['window_ended_at'])
            if b>a and max(0,min(end,b)-max(start,a))/(b-a)>=.8: candidates.append(w)
        if len(candidates)!=1: unmatched.append({**o,'link_status':'unmatched_or_ambiguous'}); continue
        w=candidates[0]
        rows.append({k:w[k] for k in ('participant_id','session_id','window_id')}|{'observer':o['observer'],'label':o['label']})
    return rows,unmatched

def main():
    p=argparse.ArgumentParser();p.add_argument('--exports',type=Path,required=True);p.add_argument('--observations',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    if a.output.exists(): raise ValueError('Refusing to overwrite linked labels')
    windows=[w for f in sorted(a.exports.glob('*.json')) for w in json.loads(f.read_text(encoding='utf-8'))['windows']]
    with a.observations.open(newline='',encoding='utf-8-sig') as f: observations=list(csv.DictReader(f))
    rows,unmatched=link(windows,observations)
    if unmatched: raise ValueError(f'{len(unmatched)} observations need independent manual clock/alignment review; no labels written')
    a.output.parent.mkdir(parents=True,exist_ok=True)
    with a.output.open('x',newline='',encoding='utf-8') as f:
        writer=csv.DictWriter(f,fieldnames=['participant_id','session_id','window_id','observer','label']);writer.writeheader();writer.writerows(rows)
    print(f'Linked {len(rows)} independent observations; no predictions included')

if __name__=='__main__':main()
