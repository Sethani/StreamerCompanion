$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$fake=@'
using System;using System.Linq;using System.Collections.Generic;using Newtonsoft.Json.Linq;
public class FakeCPH {
 public Dictionary<string,object> Globals=new Dictionary<string,object>(),Arguments=new Dictionary<string,object>();public HashSet<string> Missing=new HashSet<string>();public int Calls;public bool FailWrite,CommitThenFail,LostReply;public long Clock=2000000000000;
 public T GetGlobalVar<T>(string key,bool persist){return Globals.ContainsKey(key)?(T)Globals[key]:default(T);}
 public void SetGlobalVar(string key,object value,bool persist){if(key=="portable.wheel.state"&&FailWrite)throw new Exception("Save failed");Globals[key]=value;if(key=="portable.wheel.state"&&CommitThenFail){CommitThenFail=false;throw new Exception("Reply lost after commit");}}
 public bool ActionExists(string name){return !Missing.Contains(name);}public void SetArgument(string key,object value){Arguments[key]=value;}
 public bool RunAction(string name,bool immediate){if(name!="Sound Player - Play")throw new Exception("Unexpected action");Calls++;var a=new Dictionary<string,object>(Arguments);a["soundPlayerMode"]="play";bool ok=new Sound.CPHInline{CPH=this,args=a}.Execute();if(LostReply)throw new Exception("Lost dispatch reply");return ok;}
 public void Wait(int ms){Clock+=ms;}public void LogInfo(string t){}public void LogError(string t){}public void LogWarn(string t){}public void WebsocketBroadcastJson(string t){}
}
public class Engine:Wheel.CPHInline {protected override long Now(){return CPH.Clock;}}
public static class Checks {
 static void Check(bool v,string why){if(!v)throw new Exception(why);}static JObject P(FakeCPH f,string key="portable.wheel.state"){return (JObject)JObject.Parse((string)f.Globals[key])["payload"];}
 static void Run(FakeCPH f,string mode,params string[] pairs){var a=new Dictionary<string,object>{{"wheelActionMode",mode}};for(int i=0;i<pairs.Length;i+=2)a[pairs[i]]=pairs[i+1];new Engine{CPH=f,args=a}.Execute();}
 static FakeCPH Fixture(){var f=new FakeCPH();new Sound.CPHInline{CPH=f,args=new Dictionary<string,object>{{"soundPlayerMode","initialize"}}}.Execute();var s=P(f,"portable.walkonSound.state");s["config"]["library"]=JObject.Parse("{tone:{enabled:true,src:'http://127.0.0.1:3135/api/public/media/sound-player/11111111-1111-4111-8111-111111111111.wav'}}");f.Globals["portable.walkonSound.state"]=new JObject{{"schemaVersion",1},{"feature","walkonSound"},{"payload",s}}.ToString();Run(f,"configure","config","{profiles:{test:{entries:[{label:'One',weight:1}],settings:{minSpinSeconds:1,maxSpinSeconds:1,holdSeconds:4}}},resultSound:{enabled:true,id:'tone',volume:0.4}}");return f;}
 static string Spin(FakeCPH f){Run(f,"spin","profile","test");return (string)P(f)["currentSpin"]["id"];}
 public static void RunAll(){
  var f=Fixture();var id=Spin(f);Run(f,"result-sound","spinId",id);Check(f.Calls==0,"Sound before result");f.Clock+=1000;
  System.Threading.Tasks.Parallel.For(0,10,i=>Run(f,"result-sound","spinId",id));Check(f.Calls==1,"Multiple views duplicated sound");Check((double)P(f,"portable.walkonSound.state")["current"]["gain"]==0.4,"Gain not forwarded");Run(f,"result-sound","spinId",id);Check(f.Calls==1,"Restart/reload replayed sound");
  foreach(string action in new[]{"Sound Player - Engine","Sound Player - Play","Sound Player - Renderer"}){var m=Fixture();m.Missing.Add(action);var key=Spin(m);m.Clock+=1000;Run(m,"result-sound","spinId",key);Check(m.Calls==0&&P(m)["currentSpin"]["result"].ToString()=="One","Missing plugin blocked selection or played");}
  foreach(bool committed in new[]{false,true}){var bad=Fixture();var key=Spin(bad);bad.Clock+=1000;bad.FailWrite=!committed;bad.CommitThenFail=committed;Run(bad,"result-sound","spinId",key);Check(bad.Calls==0,"Sound before durable claim");if(committed){Run(bad,"result-sound","spinId",key);Check(bad.Calls==0,"Uncertain committed claim replayed");}}
  var lost=Fixture();var lostId=Spin(lost);lost.Clock+=1000;lost.LostReply=true;Run(lost,"result-sound","spinId",lostId);Run(lost,"result-sound","spinId",lostId);Check(lost.Calls==1,"Unknown sound dispatch retried");
  var stale=Fixture();string previous=Spin(stale),current=Spin(stale);stale.Clock+=1000;Run(stale,"result-sound","spinId",previous);Check(stale.Calls==0,"Stale result sound");stale.Clock+=5000;Run(stale,"result-sound","spinId",current);Check(stale.Calls==0,"Expired result sound");
  var legacy=Fixture();Run(legacy,"configure","config","{profiles:{test:{entries:[{label:'One',weight:1}]}}}");Check((bool)JObject.Parse((string)legacy.Globals["portable.wheel.profiles"])["resultSound"]["enabled"],"Old editor erased sound setting");
 }
}
'@
$compiled='namespace WheelSoundTest{'+$fake+'}'
foreach($entry in @{Wheel='modules/wheel/streamerbot/wheel-engine.cs';Sound='modules/sound-player/streamerbot/sound-player-engine.cs'}.GetEnumerator()){
 $source=Get-Content -Raw (Join-Path $root $entry.Value)
 $source=$source -replace 'public class CPHInline\s*\{','public class CPHInline { public WheelSoundTest.FakeCPH CPH; public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();'
 $compiled+="`nnamespace $($entry.Key){"+$source+'}'
}
Add-Type -TypeDefinition $compiled -ReferencedAssemblies (@((Get-ChildItem (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')) -CompilerOptions '/nowarn:1701,1702'
[WheelSoundTest.Checks]::RunAll()
'Wheel sound passed: real Sound Player, concurrent view dedup, exact spin/window, missing plugin silence, gain, durable claims, uncertain dispatch and old-editor preservation. Synthetic only.'
