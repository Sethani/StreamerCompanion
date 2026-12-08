$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$compiled=''
foreach($entry in @{Raffle='modules/named-raffles/streamerbot/named-raffles-engine.cs';Timers='modules/named-timers/streamerbot/named-timers-engine.cs'}.GetEnumerator()){
 $source=(Get-Content -Raw (Join-Path $root $entry.Value)) -replace 'public class CPHInline\s*\{','public class CPHInline { public RaffleHarness.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
 $compiled+="`nnamespace $($entry.Key) {"+$source+'}'
}
$sender=(& node -e "const root=process.argv[1];console.log(JSON.stringify(require(root+'/scripts/module-chat-delivery').source(require(root+'/modules/named-raffles/module.json'))))" $root)|ConvertFrom-Json
$sender=$sender -replace 'public class CPHInline\s*\{','public class CPHInline {public RaffleHarness.FakeCPH CPH;public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
$compiled+='namespace RaffleDelivery {'+$sender+'}'
$references=@((Get-ChildItem (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ((Get-Content -Raw (Join-Path $PSScriptRoot 'named-raffles-harness.cs'))+$compiled) -ReferencedAssemblies $references -CompilerOptions '/nowarn:1701,1702'
[RaffleHarness.Tests]::RunAll()
'Named Raffles actual-source tests passed, including the actual module-owned Basic sender without Chat Routing, entry replies/duplicates, weighted draws, restart/timer ownership and unknown delivery guards. Synthetic only.'
