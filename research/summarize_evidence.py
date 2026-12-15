"""Produce a software-result table from hashed run logs, not participant outcomes."""
import argparse
import csv
import hashlib
import json
import re
from pathlib import Path

def summarize(directory):
    manifest=json.loads((directory/'manifest.json').read_text(encoding='utf-8'))
    rows=[]
    for run in manifest['runs']:
        raw=(directory/run['log']).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=run['sha256']:raise ValueError('Evidence log hash mismatch: '+run['log'])
        log=raw.decode('utf-8');count=None;skipped=None
        if run['name'].startswith('sql-'):
            count=len(re.findall(r'^\s*ok \d+\b',log,re.M))
        elif run['name']=='unit':
            m=re.search(r'Tests\s+(\d+) passed',log);count=int(m[1]) if m else None
        elif run['name']=='analysis':
            m=re.search(r'Ran (\d+) tests',log);count=int(m[1]) if m else None
        elif run['name']=='browser':
            m=re.search(r'(\d+) passed \(',log);count=int(m[1]) if m else None
            m=re.search(r'(\d+) skipped',log);skipped=int(m[1]) if m else 0
        rows.append({'check':run['name'],'status':run['status'],'passed_assertions_or_tests':count,'skipped_tests':skipped,'exit_code':run['exit_code'],'log':run['log'],'sha256':run['sha256'],'scope':'local software check; not human-study evidence'})
    return rows

def main():
    p=argparse.ArgumentParser();p.add_argument('directory',type=Path);a=p.parse_args();rows=summarize(a.directory)
    with (a.directory/'software-results.csv').open('w',newline='',encoding='utf-8') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
    print(json.dumps(rows,indent=2))

if __name__=='__main__':main()
