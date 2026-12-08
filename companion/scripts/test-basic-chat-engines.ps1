$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$sources=& node -e "const root=process.argv[1],{source}=require(root+'/scripts/module-chat-delivery');console.log(JSON.stringify(['auto-shoutouts','daily-checkin','named-raffles','named-timers','reminders','spotify','wheel'].map(id=>{const m=require(root+'/modules/'+id+'/module.json');return{id,source:source(m),definition:m.streamerbot.chatDelivery}})))" $root | ConvertFrom-Json
$fake=@'
using System;
using System.Collections.Generic;
using Newtonsoft.Json.Linq;
public class FakeCPH {
 public Dictionary<string,string> Globals=new Dictionary<string,string>();
 public Dictionary<string,object> Arguments=new Dictionary<string,object>();
 public HashSet<string> Available=new HashSet<string>();public List<string> Calls=new List<string>();
 public bool FailSave,LoseResponse,Reject,FailPublishAfterSend;
 public T GetGlobalVar<T>(string key,bool persisted){return Globals.ContainsKey(key)?(T)(object)Globals[key]:default(T);}
 public void SetGlobalVar(string key,object value,bool persisted){if(FailSave||FailPublishAfterSend&&Calls.Count>0)throw new Exception("private disk path");Globals[key]=value.ToString();}
 public bool ActionExists(string action){return Available.Contains(action);}
 public void SetArgument(string key,object value){Arguments[key]=value;}
 public bool RunAction(string action,bool immediate){Calls.Add(action);if(LoseResponse)throw new Exception("private message body");return !Reject;}
 public void WebsocketBroadcastJson(string value){}
 public void LogError(string value){}
}
'@
$combined='namespace BasicFixture {'+$fake+'}'
$index=0
foreach($s in $sources){$source=$s.source -replace 'public class CPHInline\s*\{','public class CPHInline {public BasicFixture.FakeCPH CPH=new BasicFixture.FakeCPH();public System.Collections.Generic.Dictionary<string,object> args=new System.Collections.Generic.Dictionary<string,object>();';$combined+="`nnamespace BasicSender$index {"+$source+'}';$index++}
$references=@((Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
Add-Type -TypeDefinition $combined -ReferencedAssemblies $references -CompilerOptions /nowarn:1701,1702
function Check($ok,$why){if(-not $ok){throw $why}}
function Fire($e,$values){$e.args.Clear();foreach($p in $values.GetEnumerator()){$e.args[$p.Key]=$p.Value};return $e.Execute()}
$index=0
foreach($s in $sources){
 $d=$s.definition;$e=New-Object "BasicSender$index.CPHInline";$f=$e.CPH;$null=$f.Available.Add($d.basicAction)
 Check (Fire $e @{companionChatOperation='status'}) 'Initial status failed';Check ($f.Calls.Count -eq 0 -and -not $f.Globals.ContainsKey($d.policyKey)) 'Status pinned a policy or sent chat'
 $message=@{chatMessage='Fixture hello';chatTargets='twitch';chatIsReply='true';chatReplyId='message-id'}
 $empty=New-Object "BasicSender$index.CPHInline"
 foreach($policy in @('basic','routing')){
  Check (Fire $empty @{companionChatOperation='status';chatMessage='Must not send'}) 'Status must work without delivery actions'
  Check (Fire $empty @{companionChatOperation='configure';companionChatPolicy=$policy;chatMessage='Must not send'}) 'Configuration must work without delivery actions'
  Check ($empty.CPH.Calls.Count -eq 0 -and $empty.CPH.Globals[$d.policyKey] -eq $policy) 'Settings caused chat or lost the explicit policy'
  Check (-not (Fire $empty $message)) 'Missing saved delivery must reject send'
  Check ($empty.CPH.Calls.Count -eq 0) 'Unavailable saved delivery fell back'
 }
 Check (Fire $e $message) "$($s.id): basic send failed"
 Check ($f.Calls.Count -eq 1 -and $f.Calls[0] -eq $d.basicAction -and $f.Globals[$d.policyKey] -eq 'basic') 'Missing routing must use and pin Basic'
 Check ($f.Arguments['chatIsReply'] -eq $true -and $f.Arguments['chatReplyId'] -eq 'message-id') 'Reply must remain threaded'
 foreach($route in $d.routingRequirements){$null=$f.Available.Add($route)};Check (Fire $e $message) 'Saved Basic send failed'
 Check ($f.Calls[1] -eq $d.basicAction) 'Installing Routing must not change saved Basic'
 Check (Fire $e @{companionChatOperation='configure';companionChatPolicy='routing';requestId='save-one'}) 'Configure routing failed'
 Check ($f.Calls.Count -eq 2) 'Configuration sent chat'
 Check (Fire $e $message) 'Selected routing failed';Check ($f.Calls[2] -eq $d.routingAction) 'Selected route must preserve the legacy entry point'
 $f.Available.Remove($d.routingAction)|Out-Null;Check (-not (Fire $e $message)) 'Missing explicit Routing must report failure'
 Check ($f.Calls.Count -eq 3) 'Missing explicit Routing must not fall back'
 $legacy=New-Object "BasicSender$index.CPHInline";$null=$legacy.CPH.Available.Add($d.basicAction);foreach($route in $d.routingRequirements){$null=$legacy.CPH.Available.Add($route)}
 Check (Fire $legacy $message) 'Legacy route failed';Check ($legacy.CPH.Calls[0] -eq $d.routingAction -and $legacy.CPH.Globals[$d.policyKey] -eq 'routing') 'Existing imported routing must retain its policy'
 foreach($policy in @('basic','routing')){
  $lost=New-Object "BasicSender$index.CPHInline";$null=$lost.CPH.Available.Add($d.basicAction);foreach($route in $d.routingRequirements){$null=$lost.CPH.Available.Add($route)};$lost.CPH.Globals[$d.policyKey]=$policy;$lost.CPH.LoseResponse=$true
  Check (-not (Fire $lost $message)) 'Unknown send must not report confirmed'
  Check ($lost.CPH.Calls.Count -eq 1) 'Unknown send retried another path'
  $published=$lost.CPH.Globals[$d.stateKey];Check ($published -notmatch 'Fixture hello|private message body') 'Public sender state leaked chat or exception data'
  Check (($published|ConvertFrom-Json).payload.outcome -eq 'unknown') 'Unknown outcome not published'
 }
 $partial=New-Object "BasicSender$index.CPHInline";foreach($route in $d.routingRequirements){$null=$partial.CPH.Available.Add($route)};$null=$partial.CPH.Available.Add($d.basicAction);$partial.CPH.Globals[$d.policyKey]='routing';$partial.CPH.Available.Remove('Chat - Engine')|Out-Null
 Check (-not (Fire $partial $message)) 'Partial routing imports must be unavailable';Check ($partial.CPH.Calls.Count -eq 0) 'Partial routing imports triggered a send'
 $reject=New-Object "BasicSender$index.CPHInline";$null=$reject.CPH.Available.Add($d.basicAction);$reject.CPH.Reject=$true;Check (-not (Fire $reject $message)) 'Rejected request incorrectly confirmed';Check ($reject.CPH.Calls.Count -eq 1) 'Rejected request retried'
 $publish=New-Object "BasicSender$index.CPHInline";$null=$publish.CPH.Available.Add($d.basicAction);$publish.CPH.FailPublishAfterSend=$true;Check (-not (Fire $publish $message)) 'Lost publication incorrectly confirmed';Check ($publish.CPH.Calls.Count -eq 1) 'Publication failure resent chat'
 $plain=New-Object "BasicSender$index.CPHInline";$null=$plain.CPH.Available.Add($d.basicAction);Check (Fire $plain @{chatMessage='Normal message';chatIsReply='true';chatReplyId='%msgId%'}) 'Plain message rejected';Check ($plain.CPH.Arguments['chatIsReply'] -eq $false -and $plain.CPH.Arguments['chatReplyId'] -eq '') 'Unresolved reply placeholder was sent as a reply'
 $save=New-Object "BasicSender$index.CPHInline";$null=$save.CPH.Available.Add($d.basicAction);$save.CPH.FailSave=$true
 Check (-not (Fire $save $message)) 'Failed initial policy save must fail';Check ($save.CPH.Calls.Count -eq 0) 'Send occurred before policy persistence'
 $before=$f.Calls.Count;Check (-not (Fire $e @{chatMessage='Fixture';chatTargets='youtube'})) 'Unsupported platform accepted';Check ($f.Calls.Count -eq $before) 'Unsupported platform silently sent to Twitch'
 if($s.id -eq 'spotify'){$alias=New-Object "BasicSender$index.CPHInline";$null=$alias.CPH.Available.Add($d.basicAction);Check (Fire $alias @{spotifyChatMessage='Legacy now-playing';chatIsReply='true';chatReplyId='stale'}) 'Spotify service alias lost';Check ($alias.CPH.Arguments['chatMessage'] -eq 'Legacy now-playing' -and $alias.CPH.Arguments['chatIsReply'] -eq $false) 'Spotify alias must preserve plain announcement semantics'}
 $index++
}
Write-Output 'All seven generated native senders passed: basic/reply, pinned policy, preserved legacy routing, explicit missing owner, configuration without chat, failed save, unsupported target and lost responses on both paths without retry or public message leakage. No real chat.'

