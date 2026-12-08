using System;
using System.Text.RegularExpressions;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
public class CPHInline {
 const string MessageAlias={{ALIAS}};
 const string PolicyKey={{POLICY}}, StateKey={{STATE}}, Feature={{FEATURE}}, RoutingAction={{ROUTE}}, BasicAction={{BASIC}};
 class DeliveryError:Exception {public DeliveryError(string message):base(message){}}
 static readonly string[] RoutingRequirements={{ROUTE_REQUIREMENTS}};
 bool RoutingReady(){foreach(string action in RoutingRequirements)if(!CPH.ActionExists(action))return false;return true;}
 static readonly object Gate=String.Intern("streamercompanion:"+PolicyKey);
 string A(string key){object value;return args.TryGetValue(key,out value)&&value!=null?value.ToString():"";}
 string Read(string key){return CPH.GetGlobalVar<string>(key,true)??"";}
 string Policy(){string saved=Read(PolicyKey);if(saved!=""&&saved!="basic"&&saved!="routing")throw new DeliveryError("Saved chat delivery needs review; no message sent.");return saved!=""?saved:RoutingReady()?"routing":"basic";}
 void Publish(string outcome,string error=""){
  long revision=0;try{revision=(long?)JObject.Parse(Read(StateKey))["revision"]??0;}catch{}
  string policy=Policy();var envelope=new JObject{{"schemaVersion",1},{"feature",Feature},{"type","state"},{"revision",revision+1},{"payload",new JObject{{"policy",policy},{"saved",Read(PolicyKey)!=""},{"routingAvailable",RoutingReady()},{"basicAvailable",CPH.ActionExists(BasicAction)},{"outcome",outcome},{"error",error},{"requestId",A("requestId")}}}};
  string json=envelope.ToString(Formatting.None);CPH.SetGlobalVar(StateKey,json,true);try{CPH.WebsocketBroadcastJson(json);}catch{}
 }
 public bool Execute(){lock(Gate){bool dispatched=false;try{
  string operation=A("companionChatOperation");if(operation=="status"){Publish("status");return true;}
  if(operation=="configure"){
   string selected=A("companionChatPolicy");if(selected!="basic"&&selected!="routing")throw new DeliveryError("Choose Basic or Routing.");
   CPH.SetGlobalVar(PolicyKey,selected,true);Publish("saved");return true;
  }
  if(operation!=""&&operation!="send")throw new DeliveryError("Unknown chat operation; no message sent.");
  string message=A("chatMessage");bool legacyAlias=String.IsNullOrWhiteSpace(message)&&MessageAlias!="";if(legacyAlias)message=A(MessageAlias);if(String.IsNullOrWhiteSpace(message))return true;
  if(Regex.IsMatch(message.Trim(),@"^%[^%]+%$"))throw new DeliveryError("Message argument was not resolved.");
  string targets=A("chatTargets").Trim().ToLowerInvariant();if(targets!=""&&targets!="all"&&targets!="twitch")throw new DeliveryError("Unsupported chat platform; no message sent.");
  string replyId=legacyAlias?"":A("chatReplyId").Trim();if(Regex.IsMatch(replyId,@"^%[^%]+%$"))replyId="";
  bool reply=A("chatIsReply")=="1"||String.Equals(A("chatIsReply"),"true",StringComparison.OrdinalIgnoreCase);
  string policy=Policy(),action=policy=="routing"?RoutingAction:BasicAction;
  if(!CPH.ActionExists(action)||(policy=="routing"&&!RoutingReady()))throw new DeliveryError("Selected chat delivery is unavailable. Import its actions or change the saved choice; no fallback was sent.");
  // Freeze a legacy-compatible choice before the first effect. Installing or
  // removing another module later must not silently change this policy.
  if(Read(PolicyKey)=="")CPH.SetGlobalVar(PolicyKey,policy,true);
  CPH.SetArgument("chatMessage",message);CPH.SetArgument("chatTargets","twitch");CPH.SetArgument("chatReplyId",replyId);CPH.SetArgument("chatIsReply",reply&&replyId!="");
  dispatched=true;if(!CPH.RunAction(action,true))throw new DeliveryError("Chat request was not confirmed; no automatic resend was attempted.");
  Publish("requested");return true;
 }catch(Exception ex){string error=dispatched?"Chat delivery is unconfirmed; no automatic resend was attempted.":ex is DeliveryError?ex.Message:"Chat delivery could not save or verify its choice; no message was sent.";try{Publish(dispatched?"unknown":"error",error);}catch{}CPH.LogError("[chat-delivery] "+error);return false;}}}
}
