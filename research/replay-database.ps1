param([string]$Container = 'fulafia-research-20261215', [switch]$LegacyFixture)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$containerInfo = docker inspect $Container | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or -not $containerInfo) { throw 'Disposable research container not found.' }
$label = $containerInfo[0].Config.Labels.'fulafia.research'
if ($LASTEXITCODE -ne 0 -or $label -ne 'true') { throw 'Refusing a database without the disposable research label.' }
$ready = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    docker exec $Container pg_isready -U supabase_admin -d postgres | Out-Null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 1
}
if (-not $ready) { throw 'Disposable database did not become ready within 30 seconds.' }
function Invoke-SqlFile([string]$File) {
    $sqlOutput = Get-Content -LiteralPath $File -Raw | docker exec -i $Container psql -X -U supabase_admin -d postgres -v ON_ERROR_STOP=1
    $sqlOutput
    if ($LASTEXITCODE -ne 0) { throw "SQL failed: $File" }
    if ($sqlOutput -match '^\s*not ok\b') { throw "pgTAP assertion failed: $File" }
}
Invoke-SqlFile (Join-Path $PSScriptRoot 'db-bootstrap.sql')
Get-ChildItem (Join-Path $repo 'supabase/migrations') -Filter '*.sql' | Sort-Object Name | ForEach-Object {
    if ($LegacyFixture -and $_.Name -eq '20260814090000_complete_platform_foundation.sql') { Invoke-SqlFile (Join-Path $PSScriptRoot 'legacy-fixture.sql') }
    Invoke-SqlFile $_.FullName
}
if ($LegacyFixture) { Invoke-SqlFile (Join-Path $PSScriptRoot 'legacy-assertions.sql') }
Get-ChildItem (Join-Path $repo 'supabase/tests') -Filter '*.sql' | Sort-Object Name | ForEach-Object { Invoke-SqlFile $_.FullName }
