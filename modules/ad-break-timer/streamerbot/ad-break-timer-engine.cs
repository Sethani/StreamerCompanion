using System;
using System.Collections.Generic;
using System.Linq;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

public class CPHInline {
 const string Key="adBreakTimer.private.v1",PublicKey="portable.adBreakTimer.state";
 static readonly object Gate=String.Intern("streamercompanion:ad-break-timer:v1");
 protected virtual long Now(){return DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();}
 string Arg(string key){return args.ContainsKey(key)&&args[key]!=null?args[key].ToString().Trim():"";}
 string Read(string key){return CPH.GetGlobalVar<string>(key,true)??"";}
 JObject Load(){string raw=Read(Key);if(raw!=""){var s=JObject.Parse(raw);if((int?)s["schemaVersion"]!=1||s["config"] is JObject==false||s["seen"] is JArray==false||s["results"] is JObject==false)throw new Exception("Saved ad timer data needs recovery; nothing was overwritten.");return s;}return new JObject{{"schemaVersion",1},{"revision",0},{"configRevision",0},{"config",new JObject{{"enabled",false},{"title","Ads remaining"}}},{"seen",new JArray()},{"results",new JObject()},{"status","Display off"}};}
 void Save(JObject s){s["revision"]=(long)s["revision"]+1;CPH.SetGlobalVar(Key,s.ToString(Formatting.None),true);}
 bool Ready(bool clearOnly=false){try{var e=JObject.Parse(Read("portable.timers.state"));return (int?)e["schemaVersion"]==1&&(string)e["feature"]=="timers"&&(int?)e["payload"]?["ownedTimersProtocol"]==1&&CPH.ActionExists("Named Timers - Engine")&&CPH.ActionExists(clearOnly?"Named Timers - Clear Owned Timer":"Named Timers - Set Owned Timer");}catch{return false;}}
 bool Cleared(JObject display){try{var e=JObject.Parse(Read("portable.timers.state"));if((int?)e["schemaVersion"]!=1||(string)e["feature"]!="timers"||(int?)e["payload"]?["ownedTimersProtocol"]!=1)return false;var item=e["payload"]?["ownedTimers"]?["ad-break-timer"];if(item?["active"]?.Type!=JTokenType.Boolean||String.IsNullOrEmpty((string)item["runId"]))return false;return (string)item["runId"]!=(string)display["runId"]||(bool)item["active"]==false;}catch{return false;}}
 void CallTimer(string action,JObject d,string title){CPH.SetArgument("timerOwner","ad-break-timer");CPH.SetArgument("timerRunId",(string)d["runId"]);CPH.SetArgument("timerStartedAtMs",(long)d["startedAtMs"]);CPH.SetArgument("timerEndAtMs",(long)d["endAtMs"]);CPH.SetArgument("timerTitle",title);if(!CPH.RunAction(action,true))throw new Exception("Named Timers did not confirm the display update.");}
 void Sync(JObject s){var b=s["break"] as JObject;var display=s["display"] as JObject;bool active=b!=null&&(long)b["endAtMs"]>Now(),show=active&&((bool)s["config"]["enabled"]||(bool?)b["preview"]==true);
  if(!show){if(display!=null){if(!Cleared(display)){if(!Ready(true))throw new Exception("Timer cleanup imports/state unavailable. Display record retained; restore Clear Owned Timer or inspect Named Timers manually.");if((bool?)display["clearAttempted"]==true)throw new Exception("Previous timer cleanup is unconfirmed. Clear/check the owned timer manually, then check status. No resend was attempted.");display["clearAttempted"]=true;Save(s);try{CallTimer("Named Timers - Clear Owned Timer",display,"");}catch{if(!Cleared(display))throw;}if(!Cleared(display))throw new Exception("Timer cleanup is unconfirmed. Display record retained; no automatic retry was sent.");}s["display"]=null;}s["status"]=(bool)s["config"]["enabled"]?"Waiting for a confirmed ad break":"Display off";return;}
  if(!Ready())throw new Exception("Import Named Timers 1.1 or newer Engine/Set Owned Timer and run Health first.");
  if(display==null||(string)display["breakId"]!=(string)b["id"]){long start=Now();try{var old=JObject.Parse(Read("portable.timers.state"))["payload"]?["ownedTimers"]?["ad-break-timer"];if(old!=null)start=Math.Max(start,(long)old["startedAtMs"]+1);}catch{}display=new JObject{{"runId",Guid.NewGuid().ToString("N")},{"breakId",b["id"]},{"startedAtMs",start},{"endAtMs",b["endAtMs"]}};s["display"]=display;Save(s);}
  CallTimer("Named Timers - Set Owned Timer",display,(string)s["config"]["title"]);
  var accepted=JObject.Parse(Read("portable.timers.state"))["payload"]?["ownedTimers"]?["ad-break-timer"];
  if(accepted==null||(string)accepted["runId"]!=(string)display["runId"]||(bool?)accepted["active"]!=true)throw new Exception("Named Timers did not accept this display. Check status before testing again.");
  s["status"]=(bool?)b["preview"]==true?"30-second display test; no commercial requested":"Showing confirmed ad duration";
 }
 void Publish(JObject s){var b=s["break"] as JObject;bool active=b!=null&&(long)b["endAtMs"]>Now();var payload=new JObject{{"config",s["config"].DeepClone()},{"expected",s["configRevision"].ToString()},{"enabled",s["config"]["enabled"]},{"timerAvailable",Ready()},{"endAtMs",active?b["endAtMs"]:0},{"preview",active&&(bool?)b["preview"]==true},{"lastStatus",s["status"]},{"phoneDeckResults",s["results"].DeepClone()}};var e=new JObject{{"schemaVersion",1},{"feature","adBreakTimer"},{"type","state"},{"revision",s["revision"]},{"payload",payload}};string json=e.ToString(Formatting.None);CPH.SetGlobalVar(PublicKey,json,true);try{CPH.WebsocketBroadcastJson(json);}catch{}}
 void Observe(JObject s){long duration;bool valid=Int64.TryParse(Arg("adLengthMs"),out duration)&&duration>0;if(!valid){long seconds;if(!Int64.TryParse(Arg("adLength"),out seconds)||seconds<=0||seconds>3600)throw new Exception("Ad Run did not contain a valid duration.");duration=seconds*1000;}if(duration>3600000)throw new Exception("Ad duration exceeds one hour.");
  long start=Now();string stamp=Arg("startedAt");if(stamp=="")stamp=Arg("timestamp");if(stamp!=""){DateTimeOffset parsed;if(!DateTimeOffset.TryParse(stamp,System.Globalization.CultureInfo.InvariantCulture,System.Globalization.DateTimeStyles.AssumeUniversal,out parsed))throw new Exception("Invalid ad start timestamp.");start=parsed.ToUnixTimeMilliseconds();if(start>Now()+5000)throw new Exception("Ad start timestamp is in the future.");}
  string id=Arg("eventId");if(id.Length>256)throw new Exception("Ad event ID is too long.");if(id==""&&stamp!="")id="start:"+start;if(id!=""&&s["seen"].Any(x=>(string)x==id))return;
  var previous=s["break"] as JObject;
  if(previous!=null&&(bool?)previous["preview"]!=true){if(stamp!=""&&start<=(long)previous["startedAtMs"])return;if(stamp==""&&Now()<(long)previous["endAtMs"]+10000)return;}
  long end=start+duration;if(end<=Now())return;if(id=="")id=Guid.NewGuid().ToString("N");var seen=(JArray)s["seen"];seen.Add(id);while(seen.Count>128)seen.RemoveAt(0);
  s["break"]=new JObject{{"id",id},{"startedAtMs",start},{"endAtMs",end},{"preview",false}};
 }
 public bool Execute(){lock(Gate){JObject s=null;string request=Arg("requestId");try{string mode=Arg("adTimerMode");s=Load();if(request.Length>128)throw new Exception("Invalid request ID.");var results=(JObject)s["results"];if(request!=""&&results[request]!=null){Publish(s);return true;}
   if(request!=""){while(results.Count>=32)results.Properties().First().Remove();results[request]=new JObject{{"status","running"}};Save(s);}
   if(mode=="configure"){if(Arg("expected")!=s["configRevision"].ToString())throw new Exception("Settings changed. Reload before saving.");var c=JObject.Parse(Arg("config"));if(c.Count!=2||c["enabled"]?.Type!=JTokenType.Boolean||c["title"]?.Type!=JTokenType.String||String.IsNullOrWhiteSpace((string)c["title"])||((string)c["title"]).Trim().Length>80)throw new Exception("Choose a display setting and a title up to 80 characters.");c["title"]=((string)c["title"]).Trim();s["config"]=c;s["configRevision"]=(long)s["configRevision"]+1;}
   else if(mode=="enable"||mode=="disable"){s["config"]["enabled"]=mode=="enable";s["configRevision"]=(long)s["configRevision"]+1;}
   else if(mode=="event")Observe(s);
   else if(mode=="preview"){var b=s["break"] as JObject;if(b!=null&&(long)b["endAtMs"]>Now())throw new Exception("An ad timer or test is already active.");if(!Ready())throw new Exception("Import Named Timers 1.1 or newer first.");s["break"]=new JObject{{"id",Guid.NewGuid().ToString("N")},{"startedAtMs",Now()},{"endAtMs",Now()+30000},{"preview",true}};}
   else if(mode=="clear-preview"){if((bool?)s["break"]?["preview"]==true)s["break"]=null;}
   else if(mode!="initialize"&&mode!="health")throw new Exception("Unknown ad timer action.");
   if((mode=="disable"||mode=="configure"&&!(bool)s["config"]["enabled"])&&(bool?)s["break"]?["preview"]==true)s["break"]=null;
   Save(s);if(mode!="clear-preview"||!(s["break"] is JObject)||(bool?)s["break"]?["preview"]==true)Sync(s);if(request!="")results[request]=new JObject{{"status","completed"}};Save(s);Publish(s);return true;
  }catch(Exception ex){CPH.LogError("[ad-break-timer] "+ex.Message);if(s!=null){s["status"]=ex.Message;if(request!=""&&request.Length<=128)s["results"][request]=new JObject{{"status","failed"},{"error",ex.Message}};Save(s);Publish(s);}return false;}}}
}
