$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$source=Get-Content -Raw (Join-Path $root 'modules/audio-routing/streamerbot/audio-routing-engine.cs')
$start=$source.IndexOf(' private JArray ListenerDevices()');$end=$source.IndexOf(' private JObject ListenerInventory(', $start)
$source=$source.Substring(0,$start)+' private JArray ListenerDevices(){return CPH.Devices;}'+$source.Substring($end)
$source=$source.Replace('public class CPHInline {','public class CPHInline { public ListenerHarness.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();')
$harness=Get-Content -Raw (Join-Path $PSScriptRoot 'listener-audio-harness.cs')
$refs=@((Get-ChildItem (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ($harness+'namespace Native {'+$source+'}') -ReferencedAssemblies $refs -CompilerOptions '/nowarn:1701,1702'
[ListenerHarness.Tests]::RunAll()
'Listener native tests passed: independent filter ownership, untouched stream/mute/volume/normal monitoring, explicit apply/off, absent device/plugin, exclusions, feedback guard, missing sources, no replay, failed silence and uncertain-create recovery. Synthetic only.'

