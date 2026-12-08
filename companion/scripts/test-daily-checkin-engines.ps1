$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$source=(Get-Content -Raw (Join-Path $root 'modules/daily-checkin/streamerbot/daily-checkin-engine.cs')) -replace 'public class CPHInline\s*\{','public class CPHInline { public CheckinHarness.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
$references=@((Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ((Get-Content -Raw (Join-Path $PSScriptRoot 'daily-checkin-harness.cs'))+"`nnamespace Checkin {"+$source+'}') -ReferencedAssemblies $references -CompilerOptions '/nowarn:1701,1702'
[CheckinHarness.Tests]::RunAll()
'Daily Check-in actual-source synthetic tests passed: stream identity/replay/midnight/restart, shared command/redeem/first-chat, schema migration, quiet setup/pause, persistence failure and unknown chat. No live effects.'
