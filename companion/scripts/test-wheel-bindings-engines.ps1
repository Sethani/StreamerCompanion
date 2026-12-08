$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$compiled=''
foreach($entry in @{Wheel='modules/wheel/streamerbot/wheel-engine.cs';Redeem='modules/redeem-checklist/streamerbot/redeem-checklist-engine.cs'}.GetEnumerator()){
 $source=Get-Content -Raw -LiteralPath (Join-Path $root $entry.Value)
 $source=$source -replace 'public class CPHInline\s*\{','public class CPHInline { public BindingHarness.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
 $compiled+="`nnamespace $($entry.Key) {"+$source+'}'
}
$harness=Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wheel-bindings-harness.cs')
$references=@((Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ($harness+$compiled) -ReferencedAssemblies $references -CompilerOptions '/nowarn:1701,1702'
[BindingHarness.Checks]::RunAll()
'Wheel binding native passed: inert setup, frozen announcement/checklist policies, per-result exclusions, duplicate/burst/concurrent/restart-safe claims, busy/paused/missing-profile guards, failed persistence, explicit event-identity fallback and real checklist owner dedup. Synthetic only.'
