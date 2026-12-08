$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$source=Get-Content -Raw (Join-Path $root 'modules/spotify/streamerbot/spotify---scene-changed-0.cs')
$source=$source.Replace('public class CPHInline {','public class CPHInline { public Fixture.FakeCPH CPH=new Fixture.FakeCPH(); public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();')
$fake=@'
using System;
using System.Collections.Generic;
public class FakeCPH {
 public Dictionary<string,object> Globals=new Dictionary<string,object>();
 public bool Connected=true,FailScene=false;public string Scene="Starting fixture";public Action WaitHook;
 public T GetGlobalVar<T>(string key,bool persisted){return Globals.ContainsKey(key)?(T)Globals[key]:default(T);}
 public void SetGlobalVar(string key,object value,bool persisted){if(persisted)throw new Exception("No persisted writes expected");Globals[key]=value;}
 public void Wait(int ms){if(WaitHook!=null)WaitHook();}
 public bool ObsIsConnected(){return Connected;}
 public string ObsGetCurrentScene(){if(FailScene)throw new Exception();return Scene;}
 public string ProgramSnapshot;public string ObsSendRaw(string type,string data){return ProgramSnapshot==null?"{}":"{\"responseData\":{\"currentProgramSceneName\":\""+ProgramSnapshot+"\"}}";}
 public void LogWarn(string text){}
}
public class SyntheticBridge:CPHInline {
 public List<string> Forwarded=new List<string>();public bool FailForward=false;
 protected override void ForwardScene(string scene){Forwarded.Add(scene);if(FailForward)throw new Exception();}
}
'@
$refs=@((Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition ($source+"`nnamespace Fixture {"+$fake+"}") -ReferencedAssemblies $refs -CompilerOptions '/nowarn:1701,1702'
function Check($ok,$message){if(-not $ok){throw $message}}
$b=[Fixture.SyntheticBridge]::new();$b.Execute()|Out-Null
Check ($b.Forwarded.Count -eq 1 -and $b.Forwarded[0] -eq 'Starting fixture') 'Initial connection without scene argument must read program scene'
$b.args['sceneName']='Stale event';$b.CPH.Scene='Actual latest';$b.Execute()|Out-Null
Check ($b.Forwarded[1] -eq 'Actual latest') 'Queued stale event must not override actual program scene'
$b.CPH.Connected=$false;$b.Execute()|Out-Null
$b.CPH.Connected=$true;$b.CPH.FailScene=$true;$b.Execute()|Out-Null
Check ($b.Forwarded.Count -eq 2) 'Disconnected/read failure must not forward'
$b.CPH.FailScene=$false;$b.CPH.WaitHook={ $b.CPH.Globals['spotify.scene.pending']='superseded' }.GetNewClosure();$b.Execute()|Out-Null
Check ($b.Forwarded.Count -eq 2) 'Superseded notification must be discarded'
$b.CPH.WaitHook=$null;$b.FailForward=$true;$b.Execute()|Out-Null
Check ($b.Forwarded.Count -eq 3) 'Unknown HTTP outcome must not retry effects'
$b.FailForward=$false;$b.CPH.Scene='Stale cached scene';$b.CPH.ProgramSnapshot='Already selected Starting Soon';$b.Execute()|Out-Null
Check ($b.Forwarded.Count -eq 4 -and $b.Forwarded[3] -eq 'Already selected Starting Soon') 'OBS connection must use actual program snapshot before the cached scene catches up'
$export=Get-Content -Raw (Join-Path $root 'modules/spotify/streamerbot/export.json')|ConvertFrom-Json
$types=@($export.data.actions[0].triggers|ForEach-Object type)
Check (($types -join ',') -eq '14004,14001,706') 'Scene changed, OBS connected and native startup triggers required'
Write-Output 'Spotify native bridge passed: initial program scene, stale notification, disconnected/read failure, debounce supersession, no HTTP retry and startup trigger registration. No real OBS or Spotify effects.'
