using System;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
public class CPHInline {
 bool SendModuleChat(){CPH.SetArgument("companionChatOperation","send");return CPH.RunAction("Wheel - Send Chat",true);}

  static readonly object Gate=new object();
  private const string ConfigKey = "portable.wheel.profiles";
  private const string StateKey = "portable.wheel.state";
  private const string ModuleVersion = "2.7.0";
  private string Arg(string key){try{return args.ContainsKey(key)&&args[key]!=null?args[key].ToString().Trim():"";}catch{return "";}}
  private string Read(string key){try{return CPH.GetGlobalVar<string>(key,true)??"";}catch{return "";}}
  private void Broadcast(JObject value){try{CPH.WebsocketBroadcastJson(value.ToString(Formatting.None));}catch{}}
  protected virtual long Now(){return DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();}
  private double Clamp(double value,double min,double max,double fallback){if(Double.IsNaN(value)||Double.IsInfinity(value))return fallback;return Math.Max(min,Math.Min(max,value));}
  private string Colour(JToken value,string fallback){string text=(string)value??"";return System.Text.RegularExpressions.Regex.IsMatch(text,"^#[0-9a-fA-F]{6}$")?text.ToLowerInvariant():fallback;}
  private JObject Defaults(){return JObject.Parse(@"{""schemaVersion"":2,""moduleVersion"":""2.1.0"",""activeProfile"":""self-care"",""profiles"":{""self-care"":{""name"":""Self-Care"",""entries"":[{""label"":""Hydrate"",""weight"":3},{""label"":""Stretch"",""weight"":3},{""label"":""Posture check"",""weight"":3},{""label"":""Positive Affirmation"",""weight"":3},{""label"":""Touch Grass"",""weight"":1},{""label"":""Mindfull Breathing"",""weight"":3},{""label"":""Guided Mindfullness"",""weight"":1},{""label"":""Chill Song"",""weight"":2}],""settings"":{""minSpinSeconds"":5,""maxSpinSeconds"":8,""holdSeconds"":4}},""subredeem"":{""name"":""SubRedeem"",""entries"":[{""label"":""Poem"",""weight"":3},{""label"":""Sing Song"",""weight"":1},{""label"":""Short Story"",""weight"":1},{""label"":""Donate charity"",""weight"":2},{""label"":""Sketch"",""weight"":1},{""label"":""Watch video"",""weight"":3},{""label"":""Dealer's Choice"",""weight"":1},{""label"":""Hot pepper"",""weight"":1},{""label"":""Jumping Jacks"",""weight"":2},{""label"":""Try Demo/Play Game"",""weight"":1}],""settings"":{""minSpinSeconds"":5,""maxSpinSeconds"":8,""holdSeconds"":4}}},""position"":{""anchor"":""center"",""offsetX"":0,""offsetY"":0,""sizePercent"":100},""appearance"":{""opacityPercent"":100,""labelSize"":26,""labelColour"":""#ffffff"",""borderColour"":""#ffffff"",""pointerColour"":""#ffffff"",""resultColour"":""#ffffff"",""resultBackground"":""#141414"",""resultOpacityPercent"":82,""palette"":[""#e85d75"",""#f39c35"",""#f3d34a"",""#58b368"",""#3aa7a3"",""#4682d9"",""#8f63d9"",""#d760b8""]}}");}
  private JObject Normalize(JObject input){
    JObject defaults=Defaults(); JObject result=new JObject(); result["schemaVersion"]=2; result["moduleVersion"]=ModuleVersion;
    JObject sourceProfiles=input["profiles"] as JObject??new JObject(); JObject cleanProfiles=new JObject();
    foreach(JProperty property in sourceProfiles.Properties()){
      string slug=System.Text.RegularExpressions.Regex.Replace(property.Name.ToLowerInvariant(),"[^a-z0-9-]",""); if(String.IsNullOrWhiteSpace(slug)||cleanProfiles[slug]!=null)continue;
      JObject source=property.Value as JObject??new JObject(); JArray entries=new JArray();
      foreach(JToken token in source["entries"] as JArray??new JArray()){
        JObject entry=token as JObject; string label=((string)entry?["label"]??"").Trim(); double weight=(double?)entry?["weight"]??0;
        string destination=(string)entry?["checklistCategory"]??"inherit"; if(!new[]{"inherit","none","live","writing"}.Contains(destination))throw new Exception("Invalid checklist destination for Wheel result.");
        if(!String.IsNullOrWhiteSpace(label))entries.Add(new JObject{{"label",label.Substring(0,Math.Min(100,label.Length))},{"weight",Clamp(weight,0,10000,1)},{"checklistCategory",destination}});
      }
      if(entries.Count==0)continue; JObject settings=source["settings"] as JObject??new JObject(); double min=Clamp((double?)settings["minSpinSeconds"]??5,1,60,5); double max=Clamp((double?)settings["maxSpinSeconds"]??8,1,60,8); if(max<min){double swap=min;min=max;max=swap;}
      var checklist=source["checklist"] as JObject??new JObject();
      cleanProfiles[slug]=new JObject{{"name",((string)source["name"]??slug).Trim()},{"entries",entries},{"settings",new JObject{{"minSpinSeconds",min},{"maxSpinSeconds",max},{"holdSeconds",Clamp((double?)settings["holdSeconds"]??4,0,60,4)}}},{"checklist",new JObject{{"enabled",(bool?)checklist["enabled"]??false},{"category",(string)checklist["category"]=="writing"?"writing":"live"}}}};
    }
    if(cleanProfiles.Count==0)cleanProfiles=(JObject)defaults["profiles"].DeepClone(); result["profiles"]=cleanProfiles;
    string active=((string)input["activeProfile"]??"").Trim().ToLowerInvariant(); if(cleanProfiles[active]==null)active=cleanProfiles.Properties().First().Name; result["activeProfile"]=active;
    JObject p=input["position"] as JObject??new JObject(); string anchor=(string)p["anchor"]??"center"; string[] anchors={"top-left","top","top-right","left","center","right","bottom-left","bottom","bottom-right"}; if(!anchors.Contains(anchor))anchor="center";
    result["position"]=new JObject{{"anchor",anchor},{"offsetX",Clamp((double?)p["offsetX"]??0,-50,50,0)},{"offsetY",Clamp((double?)p["offsetY"]??0,-50,50,0)},{"sizePercent",Clamp((double?)p["sizePercent"]??100,20,150,100)}};
    JObject a=input["appearance"] as JObject??new JObject(); JArray palette=new JArray(); foreach(JToken item in a["palette"] as JArray??new JArray())if(palette.Count<12)palette.Add(Colour(item,"#4682d9")); if(palette.Count<2)palette=(JArray)defaults["appearance"]["palette"].DeepClone();
    result["appearance"]=new JObject{{"opacityPercent",Clamp((double?)a["opacityPercent"]??100,10,100,100)},{"labelSize",Clamp((double?)a["labelSize"]??26,12,48,26)},{"labelColour",Colour(a["labelColour"],"#ffffff")},{"borderColour",Colour(a["borderColour"],"#ffffff")},{"pointerColour",Colour(a["pointerColour"],"#ffffff")},{"resultColour",Colour(a["resultColour"],"#ffffff")},{"resultBackground",Colour(a["resultBackground"],"#141414")},{"resultOpacityPercent",Clamp((double?)a["resultOpacityPercent"]??82,0,100,82)},{"palette",palette}};
    JObject sound=input["resultSound"] as JObject??new JObject();string soundId=(string)sound["id"]??"";if(soundId.Length>100||soundId.Any(Char.IsControl))throw new Exception("Choose a registered result sound.");result["resultSound"]=new JObject{{"enabled",(bool?)sound["enabled"]??false},{"id",soundId},{"volume",Clamp((double?)sound["volume"]??1,0,1,1)}};
    return result;
  }
  private JObject Config(){
    string raw=Read(ConfigKey); JObject parsed;
    try{parsed=String.IsNullOrWhiteSpace(raw)?Defaults():JObject.Parse(raw);}catch{parsed=Defaults();}
    if(parsed["schemaVersion"]==null&&parsed["profiles"]!=null){parsed["activeProfile"]="self-care";}
    return Normalize(parsed);
  }
  private void SaveConfig(JObject config){CPH.SetGlobalVar(ConfigKey,config.ToString(Formatting.None),true);}
  private long NextRevision(){try{return ((long?)JObject.Parse(Read(StateKey))["revision"]??0)+1;}catch{return 1;}}
  private JObject IdlePayload(JObject config){string active=(string)config["activeProfile"]; JObject profile=(JObject)config["profiles"][active]; JArray summaries=new JArray();foreach(JProperty item in ((JObject)config["profiles"]).Properties())summaries.Add(new JObject{{"slug",item.Name},{"name",(string)item.Value["name"]??item.Name}});return new JObject{{"moduleVersion",ModuleVersion},{"status","idle"},{"profiles",summaries},{"activeProfile",active},{"activeProfileName",(string)profile["name"]??active},{"entries",profile["entries"].DeepClone()},{"settings",profile["settings"].DeepClone()},{"position",config["position"].DeepClone()},{"appearance",config["appearance"].DeepClone()},{"config",config.DeepClone()},{"currentSpin",JValue.CreateNull()},{"lastResult",JValue.CreateNull()},{"serverTimeMs",Now()}};}
  private void WriteState(JObject payload){if(payload["checklistResults"]==null){string raw=Read(StateKey);if(!String.IsNullOrWhiteSpace(raw))payload["checklistResults"]=JObject.Parse(raw)["payload"]?["checklistResults"]?.DeepClone()??new JObject();else payload["checklistResults"]=new JObject();}var checklist=payload["checklistResults"] as JObject??new JObject();var latest=checklist.Properties().LastOrDefault();if(payload["resultSoundRequests"]==null){var old=Read(StateKey);payload["resultSoundRequests"]=old==""?new JObject():JObject.Parse(old)["payload"]?["resultSoundRequests"]?.DeepClone()??new JObject();}payload["optionalEffectsProtocol"]=1;BindingProjection(payload);payload["checklistProtocol"]=1;payload["entryChecklistProtocol"]=1;payload["phoneDeck"]=new JObject{{"checklistStatus",latest==null?"No additions requested":(string)latest.Value["status"]??"unknown"},{"checklistPending",new JArray(checklist.Properties().Where(p=>(string)p.Value["status"]!="completed").Select(p=>new JObject{{"id",p.Name},{"label",p.Value["title"]??p.Name}}))}};JObject envelope=new JObject{{"schemaVersion",1},{"feature","wheel"},{"type","state"},{"revision",NextRevision()},{"payload",payload}};CPH.SetGlobalVar(StateKey,envelope.ToString(Formatting.None),true);Broadcast(envelope);}
  private void AddChecklist(JObject payload,JObject intent){
    string spin=(string)intent["spinId"],request=Guid.Parse(spin).ToString();var results=payload["checklistResults"] as JObject??new JObject();while(results.Count>=256&&results[spin]==null)results.Properties().First().Remove();intent["status"]="unknown";results[spin]=intent;payload["checklistResults"]=results;WriteState(payload);
    try{
      if(!CPH.ActionExists("Redeems - Add Local"))throw new Exception("Install/import Redeem Checklist 1.1.0 before enabling this integration.");
      CPH.SetArgument("requestId",request);CPH.SetArgument("localKind","wheel");CPH.SetArgument("sourceEventId",spin);CPH.SetArgument("title",(string)intent["title"]);CPH.SetArgument("details",(string)intent["details"]);CPH.SetArgument("target",(string)intent["target"]);CPH.SetArgument("category",(string)intent["category"]);CPH.SetArgument("wheelProfile",(string)intent["profile"]);
      CPH.RunAction("Redeems - Add Local",true);
      var ack=JObject.Parse(Read("portable.redeems.state"))["payload"]?["phoneDeckResults"]?[request];
      intent["status"]=(string)ack?["status"]=="completed"&&(string)ack?["itemId"]=="wheel:"+Guid.Parse(spin).ToString("N")?"completed":(string)ack?["status"]=="error"?"error":"unknown";
      intent["error"]=(string)ack?["error"]??((string)intent["status"]=="unknown"?"Outcome unconfirmed; no automatic retry.":"");
    }catch(Exception error){intent["error"]=error.Message;}
    payload["checklistResults"][spin]=intent.DeepClone();WriteState(payload);
  }
  private bool RetryChecklist(){var payload=JObject.Parse(Read(StateKey))["payload"] as JObject;string spin=Arg("spinId");var intent=payload?["checklistResults"]?[spin] as JObject;if(intent==null)throw new Exception("Retained Wheel selection not found; no spin was started.");if((string)intent["status"]=="completed")return true;AddChecklist(payload,intent);return true;}
  private JObject Spin(string requested,string user,bool wait,string bindingSpinId="",JObject binding=null){JObject config=Config();JObject all=(JObject)config["profiles"];string profile=String.IsNullOrWhiteSpace(requested)?(string)config["activeProfile"]:requested.Trim().ToLowerInvariant();JObject selected=all[profile] as JObject;if(selected==null)throw new Exception("Unknown wheel profile: "+profile);JArray entries=(JArray)selected["entries"];var eligible=new System.Collections.Generic.List<JObject>();double total=0;for(int i=0;i<entries.Count;i++){JObject e=entries[i] as JObject;double w=(double?)e?["weight"]??0;if(w>0){JObject copy=(JObject)e.DeepClone();copy["index"]=i;eligible.Add(copy);total+=w;}}if(eligible.Count==0)throw new Exception("Wheel has no weighted entries.");double pick=new Random(Guid.NewGuid().GetHashCode()).NextDouble()*total;JObject winner=eligible.Last();foreach(JObject e in eligible){pick-=(double)e["weight"];if(pick<=0){winner=e;break;}}JObject settings=(JObject)selected["settings"];double min=(double)settings["minSpinSeconds"],max=(double)settings["maxSpinSeconds"];int duration=(int)Math.Round((min+new Random(Guid.NewGuid().GetHashCode()).NextDouble()*(max-min))*1000);int hold=(int)Math.Round((double)settings["holdSeconds"]*1000);long now=Now();JObject spin=new JObject{{"id",bindingSpinId==""?Guid.NewGuid().ToString("N"):bindingSpinId},{"result",(string)winner["label"]},{"weight",(double)winner["weight"]},{"entryIndex",(int)winner["index"]},{"profile",profile},{"profileName",(string)selected["name"]??profile},{"user",user??""},{"entries",entries.DeepClone()},{"durationMs",duration},{"holdMs",hold},{"rotations",2+Math.Abs(Guid.NewGuid().GetHashCode()%4)},{"startTimeMs",now},{"endTimeMs",now+duration},{"hideTimeMs",now+duration+hold}};spin["resultSound"]=config["resultSound"].DeepClone();config["activeProfile"]=profile;SaveConfig(config);JObject payload=IdlePayload(config);payload["status"]="spinning";payload["currentSpin"]=spin;WriteState(payload);CPH.SetArgument("result",(string)winner["label"]);bool include=(bool?)selected["checklist"]?["enabled"]??false;bool overrideInclude;if(binding!=null){string policy=(string)binding["checklist"]??"inherit";include=policy=="on"?true:policy=="off"?false:include;}else if(Boolean.TryParse(Arg("addToChecklist"),out overrideInclude))include=overrideInclude;string destination=(string)winner["checklistCategory"]??"inherit";if(destination=="none")include=false;string category=destination=="live"||destination=="writing"?destination:(string)selected["checklist"]?["category"]??"live";if(include){string prefix=(string)selected["name"]??profile;string title=prefix+": "+(string)winner["label"];if(title.Length>200)title=title.Substring(0,200);AddChecklist(payload,new JObject{{"spinId",spin["id"]},{"profile",profile},{"title",title},{"details","Wheel result: "+(string)winner["label"]},{"target",(user??"").Substring(0,Math.Min(100,(user??"").Length))},{"category",category}});}if(wait)CPH.Wait(duration);return spin;}
  private bool Initialize(){JObject config=Config();SaveConfig(config);WriteState(IdlePayload(config));return true;}
  private bool Configure(){string raw=Arg("config");if(String.IsNullOrWhiteSpace(raw))throw new Exception("Wheel configuration was empty.");JObject input=JObject.Parse(raw);if(input["resultSound"]==null)input["resultSound"]=Config()["resultSound"].DeepClone();JObject config=Normalize(input);SaveConfig(config);WriteState(IdlePayload(config));return true;}
  private bool Clear(){JObject config=Config();JObject payload=IdlePayload(config);try{JObject previous=(JObject)JObject.Parse(Read(StateKey))["payload"];if(previous?["lastResult"]!=null)payload["lastResult"]=previous["lastResult"].DeepClone();}catch{}WriteState(payload);return true;}
  private bool Command(string profile){Spin(profile,Arg("userName"),true);return true;}
  private bool TriggerAdapter(){string user=Arg("userName");if(String.IsNullOrWhiteSpace(user))user=Arg("user");Spin(Arg("profile"),user,true);return true;}
  private bool Health(){JObject config=Config();int count=((JObject)config["profiles"]).Count;if(count<1)throw new Exception("No wheel profiles are configured.");CPH.LogInfo("[Wheel] Health OK: "+count+" profile(s), schema 2, module "+ModuleVersion+".");return true;}
  const string BindingKey="wheel.triggerBindings.private";
  private JObject BindingStore(){string raw=CPH.GetGlobalVar<string>(BindingKey,true);if(String.IsNullOrWhiteSpace(raw))return new JObject{{"schemaVersion",1},{"bindings",new JObject()},{"events",new JObject()},{"commands",new JObject()},{"lastStatus","Ready"}};var p=JObject.Parse(raw);if((int?)p["schemaVersion"]!=1||!(p["bindings"] is JObject)||!(p["events"] is JObject)||!(p["commands"] is JObject))throw new Exception("Unsupported Wheel binding data. Restore its private backup.");return p;}
  private void SaveBindings(JObject p){CPH.SetGlobalVar(BindingKey,p.ToString(Formatting.None),true);}
  private string BindingId(string value){Guid id;if(!Guid.TryParse(value,out id))throw new Exception("Choose a saved Wheel binding.");return id.ToString();}
  private string BindingVersion(JObject p){using(var hash=SHA256.Create())return BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(p["bindings"].ToString(Formatting.None)))).Replace("-","").ToLowerInvariant();}
  private void ExpectBindings(JObject p){if(Arg("expectedBindings")!=BindingVersion(p))throw new Exception("Bindings changed. Reload before saving; your draft is retained.");}
  private JObject ValidateBinding(JObject value){
    string name=(string)value["name"]??"",profile=(string)value["profile"]??"",template=(string)value["template"]??"The wheel for {user} landed on {result}!",checklist=(string)value["checklist"]??"inherit",busy=(string)value["busy"]??"skip";
    if(String.IsNullOrWhiteSpace(name)||name.Length>80||name.Any(Char.IsControl))throw new Exception("Use a binding name up to 80 characters.");
    if(!System.Text.RegularExpressions.Regex.IsMatch(profile,"^[a-z0-9-]{1,48}$"))throw new Exception("Choose a saved Wheel profile.");
    if(template.Length>350||template.Any(Char.IsControl)||(bool?)value["announce"]==true&&String.IsNullOrWhiteSpace(template))throw new Exception("Use a single-line announcement up to 350 characters.");
    string remaining=System.Text.RegularExpressions.Regex.Replace(template,"\\{(user|result|profile)\\}","");if(remaining.Contains("{")||remaining.Contains("}"))throw new Exception("Announcement placeholders: {user}, {result}, {profile}.");
    if(!new[]{"inherit","on","off"}.Contains(checklist)||!new[]{"skip","replace"}.Contains(busy))throw new Exception("Unsupported binding policy.");
    return new JObject{{"name",name.Trim()},{"profile",profile},{"enabled",(bool?)value["enabled"]??false},{"announce",(bool?)value["announce"]??false},{"template",template},{"checklist",checklist},{"busy",busy},{"allowInvocationIdentity",(bool?)value["allowInvocationIdentity"]??false}};
  }
  private void BindingProjection(JObject payload){try{
    var p=BindingStore();var bindings=(JObject)p["bindings"];payload["bindingProtocol"]=1;payload["triggerBindings"]=new JObject{{"expected",BindingVersion(p)},{"bindings",bindings.DeepClone()},{"results",p["commands"].DeepClone()},{"lastStatus",p["lastStatus"]??"Ready"}};
    payload["bindingAvailable"]=true;payload["bindingCount"]=bindings.Count;payload["enabledBindingCount"]=bindings.Properties().Count(b=>(bool?)b.Value["enabled"]==true);payload["bindingLastStatus"]=p["lastStatus"]??"Ready";
  }catch{payload["bindingProtocol"]=1;payload["bindingAvailable"]=false;payload["bindingCount"]=0;payload["enabledBindingCount"]=0;payload["bindingLastStatus"]="Binding settings unavailable; restore their private backup. Profile controls remain available.";payload["triggerBindings"]=new JObject{{"unavailable",true},{"bindings",new JObject()},{"results",new JObject()},{"expected",""}};}}
  private void PublishBindings(){string raw=CPH.GetGlobalVar<string>(StateKey,true);JObject payload=String.IsNullOrWhiteSpace(raw)?IdlePayload(Config()):(JObject)JObject.Parse(raw)["payload"];if(payload==null)throw new Exception("Wheel state unavailable.");payload["moduleVersion"]=ModuleVersion;WriteState(payload);}
  private bool BindingOperation(string mode){
    CPH.SetArgument("result","");
    if(mode=="run-binding"){try{return RunBinding();}catch(Exception ex){var failed=BindingStore();failed["lastStatus"]=ex.Message;SaveBindings(failed);PublishBindings();return false;}}
    if(mode=="binding-health"){PublishBindings();return true;}
    JObject p=BindingStore();string request=Arg("requestId");if(request=="")request=Guid.NewGuid().ToString();else request=BindingId(request);
    if(p["commands"][request]!=null){PublishBindings();return true;}
    try{
      string id=BindingId(Arg("wheelBindingId"));
      if(mode=="upsert-binding"){ExpectBindings(p);var b=ValidateBinding(JObject.Parse(Arg("binding")));if(p["bindings"][id]==null&&((JObject)p["bindings"]).Count>=100)throw new Exception("Use at most 100 Wheel bindings.");p["bindings"][id]=b;}
      else if(mode=="delete-binding"){ExpectBindings(p);((JObject)p["bindings"]).Remove(id);}
      else{if(p["bindings"][id]==null)throw new Exception("Saved binding not found.");p["bindings"][id]["enabled"]=mode=="enable-binding";}
      p["commands"][request]=new JObject{{"status","completed"}};p["lastStatus"]="Binding settings saved. No spin requested.";
      while(((JObject)p["commands"]).Count>128)((JObject)p["commands"]).Properties().First().Remove();SaveBindings(p);PublishBindings();return true;
    }catch(Exception ex){p=BindingStore();p["commands"][request]=new JObject{{"status","failed"},{"error",ex.Message}};while(((JObject)p["commands"]).Count>128)((JObject)p["commands"]).Properties().First().Remove();p["lastStatus"]=ex.Message;SaveBindings(p);PublishBindings();return false;}
  }
  private string EventIdentity(JObject binding){
    foreach(string key in new[]{"wheelEventId","redemptionId","msgId","messageId","requestId"}){string value=Arg(key);if(value!=""&&!System.Text.RegularExpressions.Regex.IsMatch(value,"^%[^%]+%$")){if(value.Length>256||value.Any(Char.IsControl))throw new Exception("Invalid event identity.");return value;}}
    if((bool?)binding["allowInvocationIdentity"]==true)return Guid.NewGuid().ToString();
    throw new Exception("This trigger has no stable event ID. Supply wheelEventId, or explicitly allow a new event for each native invocation.");
  }
  private string EventKey(string binding,string identity){using(var hash=SHA256.Create())return BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(binding+":"+identity))).Replace("-","").ToLowerInvariant();}
  private void StoreBindingEvent(JObject root,string key,JObject value,string status){root["events"][key]=value;root["lastStatus"]=status;while(((JObject)root["events"]).Count>256)((JObject)root["events"]).Properties().First().Remove();SaveBindings(root);}
  private JObject BindingProfile(string profile){string raw=CPH.GetGlobalVar<string>(ConfigKey,true);if(!String.IsNullOrWhiteSpace(raw)){var saved=JObject.Parse(raw);if((int?)saved["schemaVersion"]>2)throw new Exception("Unsupported Wheel profiles; no spin requested.");if(saved["profiles"]?[profile]==null)throw new Exception("Binding profile is missing. Choose a saved profile.");var original=saved["profiles"][profile]["entries"] as JArray;if(original==null||!original.Any(e=>!String.IsNullOrWhiteSpace((string)e["label"])&&(double?)e["weight"]>0))throw new Exception("Binding profile has no weighted results.");}var config=Config();var selected=config["profiles"]?[profile] as JObject;if(selected==null||!(selected["entries"] as JArray??new JArray()).Any(e=>(double?)e["weight"]>0))throw new Exception("Binding profile is missing or has no weighted results.");return selected;}
  private bool RunBinding(){
    JObject root=BindingStore();string id=BindingId(Arg("wheelBindingId"));var source=root["bindings"][id] as JObject;if(source==null)throw new Exception("Saved binding not found; no spin requested.");var binding=(JObject)source.DeepClone();string identity=EventIdentity(binding),key=EventKey(id,identity);
    if(root["events"][key]!=null){PublishBindings();return true;}
    string spinId=new Guid(Enumerable.Range(0,16).Select(i=>Convert.ToByte(key.Substring(i*2,2),16)).ToArray()).ToString("N");
    JObject record=new JObject{{"bindingId",id},{"spinId",spinId},{"profile",binding["profile"]},{"status","claimed"},{"announcement","off"}};
    if((bool?)binding["enabled"]!=true){record["status"]="skipped";StoreBindingEvent(root,key,record,"Binding paused; event skipped.");PublishBindings();return true;}
    string profile=(string)binding["profile"];BindingProfile(profile);
    string current=CPH.GetGlobalVar<string>(StateKey,true);if((string)binding["busy"]=="skip"&&!String.IsNullOrWhiteSpace(current)&&(long?)(JObject.Parse(current)["payload"]?["currentSpin"] as JObject)?["endTimeMs"]>Now()){record["status"]="skipped";StoreBindingEvent(root,key,record,"Wheel busy; event skipped without queueing.");PublishBindings();return true;}
    StoreBindingEvent(root,key,record,"Binding event claimed; no automatic retry.");
    try{
      string user=Arg("wheelUser");if(user=="")user=Arg("user");if(user=="")user=Arg("userName");if(user.Length>80)user=user.Substring(0,80);user=new string(user.Where(c=>!Char.IsControl(c)).ToArray());
      string target=Arg("wheelUser");if(target=="")target=Arg("userName");if(target=="")target=user;if(target.Length>80)target=target.Substring(0,80);
      JObject spin=Spin(profile,target,true,spinId,binding);record["result"]=spin["result"];record["status"]="selected";StoreBindingEvent(root,key,record,"Spin selected; result captured.");
      if((bool?)binding["announce"]==true){
        record["announcement"]="claimed";StoreBindingEvent(root,key,record,"Announcement requested; no automatic retry.");
        try{
          if(!CPH.ActionExists("Wheel - Send Chat"))throw new Exception("Import Wheel chat delivery actions before enabling announcements.");
          string text=System.Text.RegularExpressions.Regex.Replace((string)binding["template"],"\\{(user|result|profile)\\}",m=>m.Groups[1].Value=="user"?user:m.Groups[1].Value=="result"?(string)spin["result"]:(string)spin["profileName"]);
          if(text.Length>500)text=text.Substring(0,500);CPH.SetArgument("chatMessage",text);CPH.SetArgument("chatReplyId","");CPH.SetArgument("chatReplyUser","");CPH.SetArgument("chatIsReply",false);CPH.SetArgument("chatTargets","all");
          if(!SendModuleChat())throw new Exception("Announcement outcome unconfirmed.");record["announcement"]="requested";
        }catch(Exception error){record["announcement"]="unknown";record["error"]=error.Message;}
      }
      record["status"]="completed";StoreBindingEvent(root,key,record,(string)record["announcement"]=="unknown"?"Spin selected; announcement unconfirmed. No retry sent.":"Binding spin completed; selected effects requested.");PublishBindings();return true;
    }catch(Exception error){record["status"]="unknown";record["error"]=error.Message;try{StoreBindingEvent(root,key,record,"Binding outcome unconfirmed. Inspect the Wheel/checklist; do not rerun the event.");PublishBindings();}catch{}return false;}
  }
  private bool ResultSound(){
    var payload=JObject.Parse(Read(StateKey))["payload"] as JObject;var spin=payload?["currentSpin"] as JObject;Guid id;
    if(spin==null||!Guid.TryParse(Arg("spinId"),out id)||Arg("spinId")!=(string)spin["id"]||Now()<(long)spin["endTimeMs"]||Now()>(long)spin["hideTimeMs"])return true;
    var sound=spin["resultSound"] as JObject;if((bool?)sound?["enabled"]!=true||String.IsNullOrWhiteSpace((string)sound["id"]))return true;
    foreach(string action in new[]{"Sound Player - Engine","Sound Player - Play","Sound Player - Renderer"})if(!CPH.ActionExists(action))return true;
    var claims=payload["resultSoundRequests"] as JObject??new JObject();string key=id.ToString();if(claims[key]!=null)return true;
    claims[key]="unknown";while(claims.Count>256)claims.Properties().First().Remove();payload["resultSoundRequests"]=claims;WriteState(payload);
    try{CPH.SetArgument("id",(string)sound["id"]);CPH.SetArgument("poolId","");CPH.SetArgument("src","");CPH.SetArgument("legacyCompatibility","false");CPH.SetArgument("rejectWhenBusy","true");CPH.SetArgument("walkOnSoundRequestId",key);CPH.SetArgument("requestId",key);CPH.SetArgument("volume",((double)sound["volume"]).ToString(System.Globalization.CultureInfo.InvariantCulture));CPH.RunAction("Sound Player - Play",true);}catch{}return true;
  }
  public bool Execute(){lock(Gate)return ExecuteLocked();}
  private bool ExecuteLocked(){try{string mode=Arg("wheelActionMode").ToLowerInvariant();if(mode=="result-sound")return ResultSound();if(new[]{"upsert-binding","delete-binding","enable-binding","disable-binding","binding-health","run-binding"}.Contains(mode))return BindingOperation(mode);if(mode=="retry-checklist")return RetryChecklist();if(mode=="initialize")return Initialize();if(mode=="configure")return Configure();if(mode=="spin"){Spin(Arg("profile"),Arg("user"),false);return true;}if(mode=="trigger-spin")return TriggerAdapter();if(mode=="clear")return Clear();if(mode=="health")return Health();if(mode=="sub-spin")return Command("subredeem");if(mode=="selfcare-spin")return Command("self-care");throw new Exception("Unknown Wheel mode: "+mode);}catch(Exception ex){CPH.LogError("[Wheel] "+ex.Message);return !Arg("wheelActionMode").Contains("binding");}}
}
