using System;
using System.Collections.Generic;
using System.Linq;
using Newtonsoft.Json.Linq;
namespace AutoHarness {
public class Account { public string UserId="owner",UserLogin="broadcaster"; }
public class Clip { public string Id="Synthetic",Title="Synthetic clip"; public double Duration=5; }
public class FakeCPH {
 public Dictionary<string,object> Globals=new Dictionary<string,object>(),Arguments=new Dictionary<string,object>(); public List<string> Calls=new List<string>(); public int Fetches,Official,Failures; public bool RejectDispatch,RejectOfficial,ThrowSession;
 public HashSet<string> MissingActions=new HashSet<string>(); public bool ActionExists(string name){return !MissingActions.Contains(name);}
 public string TwitchOAuthToken="synthetic",TwitchClientId="synthetic";
 public T GetGlobalVar<T>(string key,bool persisted){return Globals.ContainsKey(key)?(T)Globals[key]:default(T);}
 public void SetGlobalVar(string key,object value,bool persisted){if(key=="autoShoutouts.private.state"&&Failures>0){Failures--;throw new Exception("Synthetic persistence failure");}if(key=="autoShoutoutSessionLogins"&&ThrowSession)throw new Exception("Synthetic session failure");Globals[key]=value;}
 public Account TwitchGetBroadcaster(){return new Account();} public Account TwitchGetBot(){return new Account{UserId="bot",UserLogin="bot"};}
 public void SetArgument(string key,object value){Arguments[key]=value;}
 public bool RunAction(string name,bool immediately){Calls.Add(name);return !RejectDispatch;}
 public bool TwitchSendShoutoutByLogin(string login){Official++;return !RejectOfficial;}
 public List<Clip> GetClipsForUser(string login,DateTime from,DateTime to,int count,bool? featured){Fetches++;return new List<Clip>{new Clip()};}
 public void WebsocketBroadcastJson(string value){} public void LogWarn(string value){}
}
public class Engine:Global.CPHInline {
 public Queue<JObject> Pages=new Queue<JObject>(); public int PagesRead;
 protected override JObject FollowPage(string user,string cursor){PagesRead++;if(Pages.Count==0)throw new Exception("Synthetic follow failure");return Pages.Dequeue();}
}
public static class Checks {
 static void Assert(bool b,string why){if(!b)throw new Exception(why);}
 static JObject Read(FakeCPH f,string key="autoShoutouts.private.state"){return JObject.Parse((string)f.Globals[key]);}
 static JObject Public(FakeCPH f){return Read(f,"portable.autoShoutouts.state")["payload"] as JObject;}
 static bool Run(Engine e,string mode,Dictionary<string,object> args=null){e.args=args??new Dictionary<string,object>();e.args["autoShoutoutMode"]=mode;if(!e.args.ContainsKey("requestId"))e.args["requestId"]=Guid.NewGuid().ToString();return e.Execute();}
 static FakeCPH Fixture(){return new FakeCPH{Globals=new Dictionary<string,object>{{"portable.shoutoutClip.state","{\"schemaVersion\":1,\"feature\":\"shoutoutClip\",\"payload\":{\"rendererProtocol\":1}}"},{"autoShoutoutFollowedLogins",new List<string>{"friend","excluded"}},{"autoShoutoutManualLogins",new List<string>{"manual"}},{"autoShoutoutExcludedLogins",new List<string>{"excluded"}},{"autoShoutoutSessionLogins",new List<string>{"previous"}}}};}
 static void Configure(Engine e,Action<JObject> change=null){Run(e,"health");var c=(JObject)Public(e.CPH)["config"].DeepClone();c["enabled"]=true;if(change!=null)change(c);Assert(Run(e,"configure",new Dictionary<string,object>{{"config",c.ToString()},{"expected",(string)Public(e.CPH)["expected"]}}),"Configure failed");}
 static void Chat(Engine e,string login="friend",string message="hello",string id="message1"){Assert(Run(e,"chat",new Dictionary<string,object>{{"userName",login},{"user",login},{"message",message},{"msgId",id}}),"Chat execution");}
 public static void RunAll(){
  var f=Fixture();var e=new Engine{CPH=f};var before=f.Globals.ToDictionary(p=>p.Key,p=>p.Value);Assert(Run(e,"initialize"),"Initialize");Assert(f.Calls.Count==0&&f.Fetches==0&&f.Official==0&&e.PagesRead==0,"Initialize effects");foreach(var p in before)Assert(Object.ReferenceEquals(p.Value,f.Globals[p.Key]),"Initialize rewrote shared state");Chat(e);Assert(f.Calls.Count==0,"Fresh automation enabled");
  Configure(e);Assert(f.Calls.Count==0,"Save sent chat");Chat(e,"excluded");Chat(e,"outsider");Chat(e,"previous");Chat(e,"broadcaster");Chat(e,"bot");Chat(e,"friend","!command");Assert(f.Calls.Count==0,"Eligibility filtering");Chat(e);Assert(f.Calls.SequenceEqual(new[]{"Auto Shoutouts - Send Chat"}),"Default plain text path");Assert(((string)f.Arguments["chatMessage"]).Contains("https://twitch.tv/friend"),"Template");Chat(e);Assert(f.Calls.Count==1,"Duplicate first chat");
  var lists=new[]{"autoShoutoutFollowedLogins","autoShoutoutManualLogins","autoShoutoutExcludedLogins"}.ToDictionary(k=>k,k=>String.Join(",",(List<string>)f.Globals[k]));Run(e,"health");foreach(var p in lists)Assert(String.Join(",",(List<string>)f.Globals[p.Key])==p.Value,"Status changed lists");
  string stale=(string)Public(f)["expected"];((List<string>)f.Globals["autoShoutoutExcludedLogins"]).Add("newexclusion");var c=Public(f)["config"].DeepClone();Assert(!Run(e,"configure",new Dictionary<string,object>{{"config",c.ToString()},{"expected",stale}}),"Stale shared state accepted");
  string request=Guid.NewGuid().ToString();var membership=new Dictionary<string,object>{{"login","newperson"},{"expected",(string)Public(f)["expected"]},{"requestId",request}};Assert(Run(e,"add",membership),"Manual add");Assert(Run(e,"add",membership),"Duplicate add");Assert(((List<string>)f.Globals["autoShoutoutManualLogins"]).Count(x=>x=="newperson")==1,"Add dedup");Assert(!Run(e,"command exclude",new Dictionary<string,object>{{"userId","viewer"},{"rawInput","friend"}}),"Untrusted command");
  var g=Fixture();var other=new Engine{CPH=g};Configure(other,cfg=>{cfg["official"]=true;cfg["clip"]=true;});g.RejectOfficial=true;Chat(other);Assert(g.Calls.Count==2&&g.Official==1&&g.Fetches==1,"Independent effects");Chat(other);Assert(g.Official==1&&g.Calls.Count==2,"Uncertain effect replayed");g.Globals.Remove("autoShoutoutSessionLogins");Chat(new Engine{CPH=g});Assert(g.Calls.Count==2,"Persisted message intent replayed after restart");
  foreach(string missing in new[]{"Shoutout Clips - Engine","Shoutout Clips - Play","Shoutout Clips - Renderer","old-protocol"}){var isolated=Fixture();var ie=new Engine{CPH=isolated};if(missing=="old-protocol")isolated.Globals["portable.shoutoutClip.state"]="{}";else isolated.MissingActions.Add(missing);Configure(ie,cfg=>{cfg["clip"]=true;cfg["official"]=true;});Chat(ie);Assert(isolated.Fetches==0&&isolated.Official==1&&isolated.Calls.SequenceEqual(new[]{"Auto Shoutouts - Send Chat"}),"Missing clip integration blocked other effects or fetched clips");Chat(ie);Assert(isolated.Official==1,"Unavailable clip caused replay");Assert((string)Public(isolated)["clipProblem"]!="","Missing clip diagnostic");}
  var busy=Fixture();var be=new Engine{CPH=busy};Configure(be,cfg=>cfg["clip"]=true);busy.Globals["portable.video.state"]=new JObject{{"payload",new JObject{{"current",new JObject{{"visible",true}}}}}}.ToString();Chat(be);Assert(busy.Fetches==0&&busy.Calls.Count==1,"Busy clip displaced another player");
  var fail=Fixture();var fe=new Engine{CPH=fail};Configure(fe);fail.Failures=1;Assert(!Run(fe,"chat",new Dictionary<string,object>{{"userName","friend"},{"msgId","failure"}}),"Failed intent should fail");Assert(fail.Calls.Count==0,"Effect before durable claim");
  var sync=Fixture();var se=new Engine{CPH=sync};Run(se,"health");var old=((List<string>)sync.Globals["autoShoutoutFollowedLogins"]).ToArray();se.Pages.Enqueue(JObject.Parse("{data:[{broadcaster_login:'newfriend'}],pagination:{cursor:'next'}}"));Assert(!Run(se,"sync follows"),"Partial sync accepted");Assert(((List<string>)sync.Globals["autoShoutoutFollowedLogins"]).SequenceEqual(old),"Partial sync lost previous list");se.Pages.Enqueue(JObject.Parse("{data:[{broadcaster_login:'newfriend'}],pagination:{}}"));Assert(Run(se,"sync follows"),"Complete sync");Assert(((List<string>)sync.Globals["autoShoutoutFollowedLogins"]).SequenceEqual(new[]{"newfriend"}),"Sync result");Assert(((List<string>)sync.Globals["autoShoutoutManualLogins"]).SequenceEqual(new[]{"manual"}),"Sync changed manual list");Assert(sync.Calls.Count==0&&sync.Official==0&&sync.Fetches==0,"Settings/sync caused shoutout");
  Assert(!Run(se,"reset session"),"Unconfirmed reset");Assert(Run(se,"reset session",new Dictionary<string,object>{{"confirmed",true}}),"Confirmed reset");Assert(((List<string>)sync.Globals["autoShoutoutSessionLogins"]).Count==0,"Reset not applied");
 }
}
}
