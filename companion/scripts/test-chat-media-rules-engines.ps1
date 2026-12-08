$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$sources=@{Walk='modules/walk-ons/streamerbot/walk-ons-engine.cs';Sound='modules/sound-player/streamerbot/sound-player-engine.cs';Video='modules/video/streamerbot/video---engine-0.cs'}
$compiled=''
foreach($entry in $sources.GetEnumerator()){
 $source=Get-Content -Raw -LiteralPath (Join-Path $root $entry.Value)
 $source=$source -replace 'public class CPHInline\s*\{','public class CPHInline { public RulesHarness.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
 $compiled+="`nnamespace $($entry.Key) {"+$source+'}'
}
$harness=Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'chat-media-rules-harness.cs')
$references=@((Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ($harness+$compiled) -ReferencedAssemblies $references -CompilerOptions '/nowarn:1701,1702'
[RulesHarness.Checks]::RunAll()
'Chat-media rules native passed: existing roster/session preservation, named priority, paused rules, matching/first-message policy, busy/rejected eligibility, test isolation, event dedup, unknown/save-failure recovery, actual sound/pool/video owners and stale/old editor guards. Synthetic only.'
