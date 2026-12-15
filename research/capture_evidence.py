"""Capture reproducible local software checks; contains no participant data."""
import argparse
import hashlib
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

def main():
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--database-container');p.add_argument('--browser-executable');p.add_argument('--replay',action='store_true');p.add_argument('--legacy-fixture',action='store_true');a=p.parse_args()
    repo=Path(__file__).resolve().parent.parent
    a.output.mkdir(parents=True,exist_ok=True)
    def command(args):
        return subprocess.run(args,cwd=repo,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,encoding='utf-8',errors='replace')
    commit=command(['git','rev-parse','HEAD']).stdout.strip()
    dirty=bool(command(['git','status','--porcelain']).stdout.strip())
    checks=[('typecheck',['npm.cmd','run','typecheck']),('unit',['npm.cmd','test']),('lint',['npm.cmd','run','lint']),('build',['npm.cmd','run','build']),('analysis',[sys.executable,'-m','unittest','discover','-s','research','-p','test_*.py'])]
    if a.browser_executable:
        os.environ['PLAYWRIGHT_CHROME_PATH']=a.browser_executable
        os.environ['RESEARCH_SCREENSHOT_DIR']=str(a.output.resolve()/'screenshots')
        checks.append(('browser',['npm.cmd','run','test:e2e']))
    if a.database_container:
        inspected=command(['docker','inspect','--format','{{index .Config.Labels "fulafia.research"}}',a.database_container])
        if inspected.returncode or inspected.stdout.strip()!='true':raise ValueError('Not a disposable research container')
        if a.replay:
            replay=['powershell.exe','-NoProfile','-File',str(repo/'research/replay-database.ps1'),'-Container',a.database_container]
            if a.legacy_fixture:replay.append('-LegacyFixture')
            checks.insert(0,('migration-replay',replay))
        # Database already migrated; each suite wraps its synthetic fixtures in a rollback.
        for f in sorted((repo/'supabase/tests').glob('*.sql')):
            copied=command(['docker','cp',str(f),a.database_container+':/tmp/'+f.name])
            if copied.returncode:raise RuntimeError(copied.stdout)
            checks.append(('sql-'+f.stem,['docker','exec',a.database_container,'psql','-X','-U','supabase_admin','-d','postgres','-v','ON_ERROR_STOP=1','-f','/tmp/'+f.name]))
        if a.legacy_fixture:
            f=repo/'research/legacy-assertions.sql';copied=command(['docker','cp',str(f),a.database_container+':/tmp/legacy-assertions.sql'])
            if copied.returncode:raise RuntimeError(copied.stdout)
            checks.append(('sql-legacy-upgrade',['docker','exec',a.database_container,'psql','-X','-U','supabase_admin','-d','postgres','-v','ON_ERROR_STOP=1','-f','/tmp/legacy-assertions.sql']))
    runs=[]
    for name,args in checks:
        start=datetime.now(timezone.utc).isoformat();r=command(args);raw=r.stdout.encode('utf-8');file=a.output/(name+'.log');file.write_bytes(raw)
        failed=r.returncode!=0 or any(line.strip().startswith('not ok ') for line in r.stdout.splitlines())
        runs.append({'name':name,'command':args,'started_at':start,'ended_at':datetime.now(timezone.utc).isoformat(),'exit_code':r.returncode,'status':'failed' if failed else 'passed','log':file.name,'sha256':hashlib.sha256(raw).hexdigest()})
        print(name,runs[-1]['status'],flush=True)
    source_hashes={str(f.relative_to(repo)).replace('\\','/'):hashlib.sha256(f.read_bytes()).hexdigest() for folder in ('src','supabase','research','tests') for f in (repo/folder).rglob('*') if f.is_file() and '__pycache__' not in str(f) and f.suffix in {'.ts','.tsx','.sql','.py','.ps1'}}
    result={'recorded_at':datetime.now(timezone.utc).isoformat(),'commit':commit,'dirty':dirty,'release_freeze':False,'runs':runs,'source_sha256':source_hashes,'limitations':['No human participants or independent classroom labels collected.','SQL harness has a minimal Storage contract, not full-service HTTP integration.','No claim of remote audiovisual or biometric accuracy validation.']}
    (a.output/'manifest.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    if any(r['status']=='failed' for r in runs):sys.exit(1)

if __name__=='__main__':main()
