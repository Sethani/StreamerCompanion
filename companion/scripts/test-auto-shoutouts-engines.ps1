$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$source=Get-Content -Raw -LiteralPath (Join-Path $root 'modules/auto-shoutouts/streamerbot/auto-shoutouts-engine.cs')
$source=$source -replace 'public class CPHInline\s*\{','public class CPHInline { public AutoHarness.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
$harness=Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'auto-shoutouts-harness.cs')
$references=@((Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ($harness+"`nnamespace Global {"+$source+'}') -ReferencedAssemblies $references -CompilerOptions '/nowarn:1701,1702'
[AutoHarness.Checks]::RunAll()
'Auto Shoutouts native passed: inert setup, shared lists, conflicts, eligibility/dedup/restart claims, independent effects, player busy, save failure, command authorization and all-or-nothing follow refresh. Synthetic only.'
