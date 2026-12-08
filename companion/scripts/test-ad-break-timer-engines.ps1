$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$compiled=''
foreach($entry in @{Ads='modules/ad-break-timer/streamerbot/ad-break-timer-engine.cs';Timers='modules/named-timers/streamerbot/named-timers-engine.cs'}.GetEnumerator()){
 $source=Get-Content -Raw -LiteralPath (Join-Path $root $entry.Value)
 $source=$source -replace 'public class CPHInline\s*\{','public class CPHInline { public AdsHarness.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
 $compiled+="`nnamespace $($entry.Key) {"+$source+'}'
}
$references=@((Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ((Get-Content -Raw (Join-Path $PSScriptRoot 'ad-break-timer-harness.cs'))+$compiled) -ReferencedAssemblies $references -CompilerOptions '/nowarn:1701,1702'
[AdsHarness.Checks]::RunAll()
'Ad Break Timer actual-source synthetic tests passed; no commercial, chat or real timer action executed.'
