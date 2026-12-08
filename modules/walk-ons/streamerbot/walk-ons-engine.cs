using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

public class CPHInline
{
    private const string StateKey = "portable.walkOns.state";
    private const string LegacyRosterKey = "walkOnRosterJson";
    private static readonly object StateLock = new object();

    public bool Execute()
    {
        lock (StateLock) { return ExecuteMode(); }
    }

    private bool ExecuteMode()
    {
        try
        {
            string mode = Arg("walkOnsMode").ToLowerInvariant();
            if (mode == "initialize") return Initialize();
            if (mode == "health") return Health();
            if (mode == "configure") return Configure();
            if (mode == "upsert") return Upsert();
            if (mode == "add") return AddCommand();
            if (mode == "delete") return Delete();
            if (mode == "remove") return RemoveCommand();
            if (mode == "watch") return Watch();
            if (mode == "reset") return Reset();
            if (mode == "list") return ListAll();
            if (mode == "test") return Test();
            if (new[] { "upsert rule", "delete rule", "test rule", "reset rules", "check rules" }.Contains(mode)) return RuleCommand(mode);
            throw new Exception("Unknown walk-on mode: " + mode);
        }
        catch (Exception ex)
        {
            CPH.LogError("[walk-ons] " + ex.Message);
            try { Write(Payload(), ex.Message); } catch {}
            return !Arg("walkOnsMode").ToLowerInvariant().Contains("rule");
        }
    }

    private JObject Defaults()
    {
        return new JObject {
            ["schemaVersion"] = 2,
            ["moduleVersion"] = "3.1.0",
            ["config"] = new JObject {
                ["roster"] = new JObject(),
                ["sounds"] = new JObject(),
                ["settings"] = new JObject { ["oncePerStream"] = true, ["defaultVolumePercent"] = 100 }
            },
            ["session"] = new JObject { ["seen"] = new JArray() },
            ["lastEvent"] = JValue.CreateNull()
        };
    }

    private bool Initialize()
    {
        JObject payload = Payload();
        if (payload["config"] == null)
        {
            payload = Defaults();
            try
            {
                string legacy = CPH.GetGlobalVar<string>(LegacyRosterKey, true);
                if (!String.IsNullOrWhiteSpace(legacy))
                {
                    JObject roster = (JObject)payload["config"]["roster"];
                    foreach (JProperty item in JObject.Parse(legacy).Properties()) roster[item.Name] = item.Value.DeepClone();
                }
            }
            catch {}
        }
        else
        {
            payload["config"] = Normalize(payload["config"] as JObject ?? new JObject());
        }
        payload["schemaVersion"] = 2;
        payload["moduleVersion"] = "3.3.0";
        payload["playerAvailabilityProtocol"] = 1;
        payload["playerProblems"] = new JObject { ["entrance-sound"]=PlayerProblem("sound",true), ["rule-sound"]=PlayerProblem("sound",false), ["rule-pool"]=PlayerProblem("soundpool",false), ["video"]=PlayerProblem("video",false) };
        payload["session"] = new JObject { ["seen"] = new JArray() };
        JObject previousRules = payload["chatRulesSession"] as JObject;
        payload["chatRulesSession"] = NewRuleSession();
        if (previousRules?["pending"] is JObject) payload["chatRulesSession"]["pending"] = previousRules["pending"].DeepClone();
        if (payload["lastEvent"] == null) payload["lastEvent"] = JValue.CreateNull();
        return Write(payload);
    }

    private bool Health()
    {
        JObject payload = Payload();
        JObject config = payload["config"] as JObject ?? new JObject();
        CPH.LogInfo("[walk-ons] Health OK: schema=2 module=3.1.0 people=" + ((JObject)(config["roster"] ?? new JObject())).Count + " sounds=" + ((JObject)(config["sounds"] ?? new JObject())).Count);
        return Write(payload);
    }

    private bool Configure()
    {
        JObject payload = Payload();
        JObject normalized = Normalize(JObject.Parse(Arg("config")));
        // Roster/settings editors (including older clients) never replace general rules.
        normalized["rules"] = payload["config"]?["rules"]?.DeepClone() ?? new JObject();
        payload["config"] = normalized;
        payload["schemaVersion"] = 2;
        payload["moduleVersion"] = "3.1.0";
        return Write(payload);
    }

    private JObject Normalize(JObject input)
    {
        JObject roster = new JObject();
        JObject suppliedRoster = input["roster"] as JObject ?? new JObject();
        foreach (JProperty property in suppliedRoster.Properties())
        {
            string login = Login(property.Name);
            JObject item = property.Value as JObject;
            if (login == "" || item == null) continue;
            string type = Choice((string)item["type"], new[] { "sound", "soundpool", "video" }, "sound");
            roster[login] = new JObject {
                ["enabled"] = (bool?)item["enabled"] ?? true,
                ["type"] = type,
                ["value"] = Limit((string)item["value"], 80),
                ["poolId"] = Id((string)item["poolId"]),
                ["choices"] = NormalizeChoices(item["choices"] as JArray),
                ["title"] = Limit((string)item["title"], 140),
                ["volume"] = Clamp((double?)item["volume"] ?? 1, 0, 1)
            };
        }
        JObject sounds = new JObject();
        JObject suppliedSounds = input["sounds"] as JObject ?? new JObject();
        foreach (JProperty property in suppliedSounds.Properties())
        {
            string id = Id(property.Name);
            JObject item = property.Value as JObject;
            if (id == "" || item == null) continue;
            sounds[id] = new JObject {
                ["id"] = id,
                ["label"] = Limit((string)item["label"] ?? id, 80),
                ["src"] = Limit((string)item["src"], 500),
                ["enabled"] = (bool?)item["enabled"] ?? true
            };
        }
        JObject settings = input["settings"] as JObject ?? new JObject();
        return new JObject {
            ["roster"] = roster,
            ["sounds"] = sounds,
            ["rules"] = input["rules"]?.DeepClone() ?? new JObject(),
            ["settings"] = new JObject {
                ["oncePerStream"] = (bool?)settings["oncePerStream"] ?? true,
                ["defaultVolumePercent"] = Clamp((double?)settings["defaultVolumePercent"] ?? 100, 0, 100)
            }
        };
    }

    private JArray NormalizeChoices(JArray input)
    {
        JArray result = new JArray();
        if (input == null) return result;
        foreach (JToken token in input)
        {
            string value = Id((string)token["value"]);
            double weight = Clamp((double?)token["weight"] ?? 1, 0, 1000);
            if (value != "" && weight > 0) result.Add(new JObject { ["value"] = value, ["weight"] = weight });
        }
        return result;
    }

    private bool Upsert()
    {
        JObject payload = Payload();
        JObject config = payload["config"] as JObject ?? (JObject)Defaults()["config"];
        JObject roster = config["roster"] as JObject ?? new JObject();
        string login = Login(Arg("login"));
        if (login == "") throw new Exception("Login is required.");
        JObject item;
        string raw = Arg("item");
        if (raw != "") item = JObject.Parse(raw);
        else item = new JObject {
            ["enabled"] = BooleanArg("enabled", true), ["type"] = Arg("type"), ["value"] = Arg("value"),
            ["choices"] = Parse(Arg("choices")), ["title"] = Arg("title"), ["volume"] = NumberArg("volume", 1)
        };
        JObject normalized = Normalize(new JObject {
            ["roster"] = new JObject { [login] = item }, ["sounds"] = config["sounds"], ["settings"] = config["settings"]
        });
        roster[login] = normalized["roster"][login];
        config["roster"] = roster;
        payload["config"] = config;
        return Write(payload);
    }

    private bool AddCommand()
    {
        string[] parts = Arg("rawInput").Split(new[] { ' ' }, 3, StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 3) throw new Exception("Usage: !walkonadd login sound soundid OR soundpool soundA:3 soundB:1 OR video videoid title");
        string type = parts[1].ToLowerInvariant(), rest = parts[2], value = rest, title = "";
        JArray choices = new JArray();
        if (type == "video")
        {
            string[] video = rest.Split(new[] { ' ' }, 2, StringSplitOptions.RemoveEmptyEntries);
            value = video.Length > 0 ? video[0] : "";
            title = video.Length > 1 ? video[1] : "";
        }
        else if (type == "soundpool")
        {
            value = "";
            foreach (string entry in rest.Split(new[] { ' ', ',' }, StringSplitOptions.RemoveEmptyEntries))
            {
                string[] pair = entry.Split(':');
                double weight = 1;
                if (pair.Length > 1) Double.TryParse(pair[1], NumberStyles.Any, CultureInfo.InvariantCulture, out weight);
                if (pair[0] != "" && weight > 0) choices.Add(new JObject { ["value"] = pair[0], ["weight"] = weight });
            }
        }
        CPH.SetArgument("login", parts[0]); CPH.SetArgument("type", type); CPH.SetArgument("value", value);
        CPH.SetArgument("choices", choices.ToString(Formatting.None)); CPH.SetArgument("title", title);
        CPH.SetArgument("volume", "1"); CPH.SetArgument("enabled", "true");
        return Upsert();
    }

    private bool Delete()
    {
        JObject payload = Payload();
        JObject roster = payload["config"]?["roster"] as JObject;
        if (roster != null) roster.Remove(Login(Arg("login")));
        return Write(payload);
    }

    private bool RemoveCommand() { CPH.SetArgument("login", Arg("rawInput")); return Delete(); }

    private bool Reset()
    {
        JObject payload = Payload();
        string login = Login(Arg("login")); if (login == "") login = Login(Arg("rawInput"));
        JArray seen = payload["session"]?["seen"] as JArray ?? new JArray();
        if (login == "" || login == "all") seen.RemoveAll();
        else for (int index = seen.Count - 1; index >= 0; index--) if (Login((string)seen[index]) == login) seen.RemoveAt(index);
        payload["session"] = new JObject { ["seen"] = seen };
        return Write(payload);
    }

    private bool Watch()
    {
        string login = Login(Arg("userName")); if (login == "") login = Login(Arg("user"));
        string message = Arg("message");
        if (login == "") return true;
        JObject payload = Payload();
        ObserveRules(payload, login, message);
        JObject person = payload["config"]?["roster"]?[login] as JObject;
        bool namedEligible = person != null && ((bool?)person["enabled"] ?? true) &&
            (!((bool?)payload["config"]?["settings"]?["oncePerStream"] ?? true) || !Contains(payload["session"]?["seen"] as JArray ?? new JArray(), login));
        if (!message.StartsWith("!") && namedEligible) {
            if (Rules(payload).Count > 0) { string messageId = Arg("msgId"); if (messageId == "") messageId = Arg("messageId"); if (messageId != "") { if (payload["chatRuleEvents"] == null) payload["chatRuleEvents"] = new JObject(); payload["chatRuleEvents"][RuleEventId(messageId)] = "named entrance"; while (((JObject)payload["chatRuleEvents"]).Count > 256) ((JObject)payload["chatRuleEvents"]).Properties().First().Remove(); Write(payload); } }
            return Trigger(login, false);
        }
        return WatchRules(login, message);
    }

    private bool Test()
    {
        string login = Login(Arg("login"));
        if (login == "") throw new Exception("Test login is required.");
        return Trigger(login, true);
    }

    private string PlayerProblem(string type, bool named) {
        string[] actions=type=="video"?new[]{"Video - Engine","Video - Play","Video - Renderer"}:new[]{"Sound Player - Engine",named?"Sound Player - Play Assigned":type=="soundpool"?"Sound Player - Play Pool":"Sound Player - Play","Sound Player - Renderer"};
        foreach(string action in actions)if(!CPH.ActionExists(action))return "Import the selected player actions: "+action+".";
        if(type=="video"){var owner=OwnerPayload("portable.video.state");if((int?)owner["rendererProtocol"]!=1 || (int?)owner["brbRequestProtocol"]!=1)return "Initialize Video Player 2.7.0 or newer before playback.";}
        return "";
    }
    private bool Trigger(string login, bool test)
    {
        JObject payload = Payload();
        JObject item = payload["config"]?["roster"]?[login] as JObject;
        if (item == null || !((bool?)item["enabled"] ?? true)) return true;
        JArray seen = payload["session"]?["seen"] as JArray ?? new JArray();
        bool once = (bool?)payload["config"]?["settings"]?["oncePerStream"] ?? true;
        if (!test && once && Contains(seen, login)) return true;
        if (Busy()) { return Write(payload, "Media busy; the entrance remains eligible."); }
        string type = (string)item["type"] ?? "", value = (string)item["value"] ?? "";
        string problem=PlayerProblem(type,true);if(problem!="")return Write(payload,problem);
        // Weighted selection belongs to Sound Player; do not draw in the parent.
        if (value == "" && type != "soundpool") throw new Exception(login + " has incomplete configuration.");
        CPH.SetArgument("id", value);
        CPH.SetArgument("volume", ((double?)item["volume"] ?? 1).ToString(CultureInfo.InvariantCulture));
        if (type == "video")
        {
            string title = (string)item["title"] ?? ""; if (title == "") title = login + " has entered chat";
            CPH.SetArgument("title", title);
            string videoRequest = Guid.NewGuid().ToString();
            CPH.SetArgument("videoRequestId", videoRequest);
            CPH.SetArgument("brbRequestId", videoRequest);
            if (!CPH.RunAction("Video - Play", true)) throw new Exception("Video player rejected the walk-on.");
            JObject video = JObject.Parse(CPH.GetGlobalVar<string>("portable.video.state", true) ?? "{}");
            if ((string)video["payload"]?["lastAcceptedRequestId"] != videoRequest) throw new Exception("Video player rejected the walk-on.");
        }
        else
        {
            if (!CPH.ActionExists("Sound Player - Play Assigned")) throw new Exception("Sound Player is not imported.");
            string requestId = Guid.NewGuid().ToString();
            CPH.SetArgument("walkOnSoundRequestId", requestId);
            CPH.SetArgument("login", login);
            if (!CPH.RunAction("Sound Player - Play Assigned", true)) throw new Exception("Sound player rejected the walk-on.");
            JObject playback = JObject.Parse(CPH.GetGlobalVar<string>("portable.walkonSound.state", true) ?? "{}");
            if ((string)playback["payload"]?["lastAcceptedRequestId"] != requestId) throw new Exception("Sound player rejected the walk-on.");
        }
        if (!test && !Contains(seen, login)) seen.Add(login);
        payload["session"] = new JObject { ["seen"] = seen };
        payload["lastEvent"] = new JObject { ["login"] = login, ["type"] = type, ["value"] = value, ["atMs"] = Now(), ["test"] = test };
        return Write(payload);
    }

    private bool Busy()
    {
        return Visible("portable.video.state", "current") || Visible("portable.shoutoutClip.state", "clip") || Visible("portable.walkonSound.state", "current");
    }

    private bool Visible(string key, string part)
    {
        try { return (bool?)JObject.Parse(CPH.GetGlobalVar<string>(key, true) ?? "")["payload"]?[part]?["visible"] ?? false; }
        catch { return false; }
    }

    private bool ListAll()
    {
        JObject roster = Payload()["config"]?["roster"] as JObject ?? new JObject();
        List<string> names = new List<string>();
        foreach (JProperty item in roster.Properties()) names.Add(item.Name + ":" + ((string)item.Value["type"] ?? "?"));
        names.Sort(); CPH.LogInfo(names.Count == 0 ? "[walk-ons] None configured." : "[walk-ons] " + String.Join(", ", names));
        return true;
    }

    private void EnsureRuleConfig(JObject p) { if (p["config"] != null) return; p["config"] = Defaults()["config"]; string legacy = CPH.GetGlobalVar<string>(LegacyRosterKey, true); if (!String.IsNullOrWhiteSpace(legacy)) { JObject roster = JObject.Parse(legacy); p["config"]["roster"] = roster.DeepClone(); } }
    private JObject NewRuleSession() { return new JObject { ["first"] = new JObject(), ["used"] = new JObject(), ["pending"] = new JObject() }; }
    private bool RuleCommand(string mode)
    {
        string request = Arg("requestId"); if (request == "") request = Guid.NewGuid().ToString(); else request = RuleId(request);
        JObject p = Payload(); if (p["ruleCommandResults"] == null) p["ruleCommandResults"] = new JObject();
        if (p["ruleCommandResults"][request] != null) return true;
        p["ruleCommandResults"][request] = new JObject { ["status"] = "pending", ["error"] = "Operation claimed; no automatic retry." };
        while (((JObject)p["ruleCommandResults"]).Count > 128) ((JObject)p["ruleCommandResults"]).Properties().First().Remove();
        Write(p);
        try {
            if (mode == "upsert rule") UpsertRule(); else if (mode == "delete rule") DeleteRule(); else if (mode == "test rule") TestRule(); else if (mode == "reset rules") ResetRules(); else CheckRules();
            p = Payload(); string error = (string)p["lastError"] ?? "";
            p["ruleCommandResults"][request] = new JObject { ["status"] = error == "" ? "completed" : (int?)p["rulesPendingCount"] > 0 ? "unknown" : "failed", ["error"] = error };
            return Write(p, error);
        } catch (Exception ex) {
            p = Payload(); p["ruleCommandResults"][request] = new JObject { ["status"] = ((JObject)RuleSession(p)["pending"]).Count > 0 ? "unknown" : "failed", ["error"] = ex.Message }; Write(p, ex.Message); return false;
        }
    }
    private JObject RuleSession(JObject p) { if (p["chatRulesSession"] == null) p["chatRulesSession"] = NewRuleSession(); return (JObject)p["chatRulesSession"]; }
    private JObject Rules(JObject p) { return p["config"]?["rules"] as JObject ?? new JObject(); }
    private string RulesVersion(JObject p) { using (var hash = SHA256.Create()) return BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(Rules(p).ToString(Formatting.None)))).Replace("-", "").ToLowerInvariant(); }
    private void ExpectRules(JObject p) { if (Arg("expectedRules") != RulesVersion(p)) throw new Exception("Rules changed. Reload before saving; your draft is retained."); }
    private string RuleId(string value) { Guid id; if (!Guid.TryParse(value, out id)) throw new Exception("Invalid rule identity."); return id.ToString(); }
    private JObject ValidateRule(JObject input)
    {
        string label = (string)input["label"] ?? ""; if (String.IsNullOrWhiteSpace(label) || label.Length > 80) throw new Exception("Use a rule name up to 80 characters.");
        string audience = (string)input["audience"] ?? "selected", when = (string)input["when"] ?? "first-match", condition = (string)input["condition"] ?? "any", type = (string)input["type"] ?? "sound";
        if (!new[] { "anyone", "selected" }.Contains(audience) || !new[] { "first-match", "first-ordinary", "once-rule", "every-match" }.Contains(when) || !new[] { "any", "contains", "exact", "prefix" }.Contains(condition) || !new[] { "sound", "soundpool", "video" }.Contains(type)) throw new Exception("Unsupported rule choice.");
        var people = new SortedSet<string>(StringComparer.Ordinal); var suppliedPeople = input["people"] as JArray ?? new JArray();
        if (suppliedPeople.Count > 200) throw new Exception("Use at most 200 people per rule.");
        foreach (var person in suppliedPeople) { string login = ((string)person ?? "").Trim().TrimStart('@').ToLowerInvariant(); if (!Regex.IsMatch(login, "^[a-z0-9_]{1,25}$")) throw new Exception("People must be Twitch logins."); people.Add(login); }
        if (audience == "selected" && people.Count == 0) throw new Exception("Choose at least one person, or choose Anyone.");
        string text = (string)input["text"] ?? "", prefix = (string)input["commandPrefix"] ?? "!";
        if (text.Length > 160 || condition != "any" && String.IsNullOrWhiteSpace(text) || prefix.Length < 1 || prefix.Length > 8) throw new Exception("Use a condition up to 160 characters and a command prefix of 1–8 characters.");
        string value = (string)input["value"] ?? ""; if (!Regex.IsMatch(value, "^[a-z0-9_-]{1,80}$")) throw new Exception("Choose a registered sound, saved pool or video.");
        double volume = (double?)input["volume"] ?? 1; int priority = (int?)input["priority"] ?? 100;
        if (Double.IsNaN(volume) || Double.IsInfinity(volume) || volume < 0 || volume > 1 || priority < 0 || priority > 1000) throw new Exception("Use volume 0–100% and priority 0–1000.");
        return new JObject { ["label"] = label.Trim(), ["enabled"] = (bool?)input["enabled"] ?? false, ["priority"] = priority, ["audience"] = audience, ["people"] = JArray.FromObject(people), ["when"] = when, ["condition"] = condition, ["text"] = text, ["caseSensitive"] = (bool?)input["caseSensitive"] ?? false, ["ignoreCommands"] = (bool?)input["ignoreCommands"] ?? true, ["commandPrefix"] = prefix, ["type"] = type, ["value"] = value, ["volume"] = volume, ["title"] = Limit((string)input["title"], 140) };
    }
    private bool UpsertRule()
    {
        JObject p = Payload(); ExpectRules(p); string id = RuleId(Arg("ruleId")); JObject rule = ValidateRule(JObject.Parse(Arg("rule"))), rules = Rules(p);
        if (rules[id] == null && rules.Count >= 100) throw new Exception("Use at most 100 chat-media rules.");
        rules[id] = rule; if (p["config"] == null) p["config"] = Defaults()["config"]; p["config"]["rules"] = rules;
        // Editing never resets a rule's session identity or eligibility.
        return Write(p);
    }
    private bool DeleteRule() { JObject p = Payload(); ExpectRules(p); Rules(p).Remove(RuleId(Arg("ruleId"))); return Write(p); }
    private bool Audience(JObject rule, string login, string message)
    {
        if (BooleanArg("isInternal", false) || (bool?)rule["ignoreCommands"] != false && message.StartsWith((string)rule["commandPrefix"] ?? "!", StringComparison.Ordinal)) return false;
        return (string)rule["audience"] == "anyone" || Contains(rule["people"] as JArray ?? new JArray(), login);
    }
    private bool Condition(JObject rule, string message)
    {
        string condition = (string)rule["condition"], text = (string)rule["text"] ?? "";
        StringComparison comparison = (bool?)rule["caseSensitive"] == true ? StringComparison.Ordinal : StringComparison.OrdinalIgnoreCase;
        return condition == "any" || condition == "contains" && message.IndexOf(text, comparison) >= 0 || condition == "exact" && String.Equals(message, text, comparison) || condition == "prefix" && message.StartsWith(text, comparison);
    }
    private void ObserveRules(JObject p, string login, string message)
    {
        bool changed = false, limited = false; JObject first = (JObject)RuleSession(p)["first"];
        foreach (var property in Rules(p).Properties()) {
            var rule = (JObject)property.Value;
            if ((bool?)rule["enabled"] != true || (string)rule["when"] != "first-ordinary" || !Audience(rule, login, message)) continue;
            var people = first[property.Name] as JObject ?? new JObject();
            if (people[login] == null) { if (people.Count >= 2000 || first.Properties().Sum(v => (v.Value as JObject)?.Count ?? 0) >= 10000) { limited = true; continue; } people[login] = Condition(rule, message); first[property.Name] = people; changed = true; }
        }
        if (changed || limited) Write(p, limited ? "Rule observation limit reached; review/reset general eligibility." : "");
    }
    private string Eligibility(string id, JObject rule, string login) { return id + ":" + ((string)rule["when"] == "once-rule" ? "all" : login); }
    private bool WatchRules(string login, string message)
    {
        JObject p = Payload(), session = RuleSession(p);
        if (((JObject)session["pending"]).Count > 0) return Write(p, "Rule playback is unconfirmed. Check pending playback before another attempt.");
        foreach (var property in Rules(p).Properties().OrderBy(v => (int?)v.Value["priority"] ?? 100)) {
            var rule = (JObject)property.Value; string id = property.Name, when = (string)rule["when"], key = Eligibility(id, rule, login);
            if ((bool?)rule["enabled"] != true || !Audience(rule, login, message)) continue;
            if (when == "first-ordinary" ? (bool?)session["first"]?[id]?[login] != true : !Condition(rule, message)) continue;
            if (when != "every-match" && session["used"]?[key] != null) continue;
            if (session["pending"]?[key] != null) return Write(p, "Rule playback is unconfirmed. Check pending playback before another attempt.");
            string eventId = Arg("msgId"); if (eventId == "") eventId = Arg("messageId");
            if (eventId == "" && when == "every-match") return Write(p, "Message identity missing; repeated-media rule skipped.");
            string eventKey = RuleEventId(eventId == "" ? Guid.NewGuid().ToString() : eventId);
            // One general-rule effect per event, even if a higher priority rule becomes ineligible later.
            if (p["chatRuleEvents"]?[eventKey] != null) return true;
            if (RuleBusy()) { if (p["chatRuleEvents"] == null) p["chatRuleEvents"] = new JObject(); p["chatRuleEvents"][eventKey] = "busy skipped"; while (((JObject)p["chatRuleEvents"]).Count > 256) ((JObject)p["chatRuleEvents"]).Properties().First().Remove(); return Write(p, "Media busy; the rule remains eligible for a future message."); }
            return PlayRule(p, id, rule, login, false, eventKey);
        }
        return true;
    }
    private bool TestRule()
    {
        JObject p = Payload(); string id = RuleId(Arg("ruleId")); var rule = Rules(p)[id] as JObject; if (rule == null) throw new Exception("Saved rule not found.");
        string login = Login(Arg("sampleLogin")); if (login == "") login = "preview";
        string request = Arg("requestId"); if (request != "") { request = RuleId(request); if (p["chatRuleTests"]?[request] != null) return true; }
        else request = Guid.NewGuid().ToString();
        if (((JObject)RuleSession(p)["pending"]).Count > 0) return Write(p, "Check unconfirmed rule playback before testing again.");
        if (RuleBusy()) return Write(p, "Media busy; rule test not played.");
        return PlayRule(p, id, rule, login, true, request);
    }
    private bool PlayRule(JObject p, string id, JObject rule, string login, bool test, string eventKey)
    {
        if (!test && ((JObject)RuleSession(p)["used"]).Count >= 10000) return Write(p, "Rule session limit reached; review/reset general eligibility.");
        string type = (string)rule["type"], value = (string)rule["value"], key = test ? "test:" + eventKey : Eligibility(id, rule, login), ownerKey = type == "video" ? "portable.video.state" : "portable.walkonSound.state";
        string action = type == "video" ? "Video - Play" : type == "soundpool" ? "Sound Player - Play Pool" : "Sound Player - Play";
        string problem=PlayerProblem(type,false);if(problem!="")return Write(p,problem);
        string ownerRequest = Guid.NewGuid().ToString();
        JObject claim = new JObject { ["ruleId"] = id, ["login"] = login, ["ownerKey"] = ownerKey, ["ownerRequest"] = ownerRequest, ["test"] = test, ["when"] = rule["when"], ["status"] = "unknown" };
        RuleSession(p)["pending"][key] = claim;
        string events = test ? "chatRuleTests" : "chatRuleEvents"; if (p[events] == null) p[events] = new JObject(); p[events][eventKey] = "claimed";
        while (((JObject)p[events]).Count > 256) ((JObject)p[events]).Properties().First().Remove();
        Write(p); // Durable intent precedes all owner calls. A crash never replays this claim.
        CPH.SetArgument("id", type == "soundpool" ? "" : value); CPH.SetArgument("poolId", type == "soundpool" ? value : ""); CPH.SetArgument("src", ""); CPH.SetArgument("legacyCompatibility", "false"); CPH.SetArgument("rejectWhenBusy", "true");
        CPH.SetArgument("volume", ((double)rule["volume"]).ToString(CultureInfo.InvariantCulture)); CPH.SetArgument("title", ((string)rule["title"] ?? "").Replace("{login}", login)); CPH.SetArgument("muted", false); CPH.SetArgument("loop", false);
        CPH.SetArgument("requestId", ownerRequest); CPH.SetArgument("walkOnSoundRequestId", ownerRequest); CPH.SetArgument("videoRequestId", ownerRequest);
        // Video's existing guarded request protocol is shared with BRB; this does not start/control BRB.
        CPH.SetArgument("brbRequestId", type == "video" ? ownerRequest : "");
        try { CPH.RunAction(action, true); } catch { }
        JObject owner = OwnerPayload(ownerKey);
        bool accepted = (string)owner["lastAcceptedRequestId"] == ownerRequest || type != "video" && owner["acceptedRequests"]?[ownerRequest] != null || type == "video" && owner["acceptedBrbRequests"]?[ownerRequest] != null;
        bool rejected = !accepted && type != "video" && (string)owner["phoneDeckResults"]?[ownerRequest]?["status"] == "failed";
        if (accepted) FinishRule(p, key, claim, true);
        else if (rejected) FinishRule(p, key, claim, false);
        return Write(p, accepted ? "" : rejected ? "Rule rejected; eligibility retained." : "Rule playback unconfirmed. Check pending playback; no retry was sent.");
    }
    private JObject OwnerPayload(string key) { try { return JObject.Parse(CPH.GetGlobalVar<string>(key, true) ?? "{}")["payload"] as JObject ?? new JObject(); } catch { return new JObject(); } }
    private void FinishRule(JObject p, string key, JObject claim, bool accepted)
    {
        JObject session = RuleSession(p); session["pending"]?[key]?.Parent.Remove();
        if (accepted && (bool?)claim["test"] != true && (string)claim["when"] != "every-match") session["used"][key] = true;
        p["lastRuleEvent"] = new JObject { ["ruleId"] = claim["ruleId"], ["accepted"] = accepted, ["test"] = claim["test"], ["atMs"] = Now() };
    }
    private bool CheckRules()
    {
        JObject p = Payload(), pending = (JObject)RuleSession(p)["pending"];
        foreach (var property in pending.Properties().ToArray()) {
            var claim = (JObject)property.Value; string request = (string)claim["ownerRequest"]; var owner = OwnerPayload((string)claim["ownerKey"]);
            bool accepted = (string)owner["lastAcceptedRequestId"] == request || owner["acceptedRequests"]?[request] != null || owner["acceptedBrbRequests"]?[request] != null;
            if (accepted) FinishRule(p, property.Name, claim, true); else if ((string)owner["phoneDeckResults"]?[request]?["status"] == "failed") FinishRule(p, property.Name, claim, false);
        }
        return Write(p, pending.Count > 0 ? "Some rule playback is still unconfirmed. No retry was sent." : "");
    }
    private bool ResetRules()
    {
        if (!BooleanArg("confirmed", false)) throw new Exception("Confirm clearing rule eligibility after checking playback.");
        JObject p = Payload(); string id = Arg("ruleId"); var session = RuleSession(p);
        if (id == "" || id == "all") p["chatRulesSession"] = NewRuleSession();
        else { id = RuleId(id); ((JObject)session["first"]).Remove(id); foreach (string part in new[] { "used", "pending" }) foreach (var property in ((JObject)session[part]).Properties().Where(v => v.Name.StartsWith(id + ":", StringComparison.Ordinal) || (string)(v.Value as JObject)?["ruleId"] == id).ToArray()) property.Remove(); }
        // Event/test claims remain: a reset allows future messages, never replay of an old event.
        return Write(p);
    }
    private bool RuleBusy() { foreach (string key in new[] { "portable.video.state", "portable.shoutoutClip.state", "portable.walkonSound.state" }) { string raw = CPH.GetGlobalVar<string>(key, true); if (String.IsNullOrWhiteSpace(raw)) continue; try { var p = JObject.Parse(raw)["payload"]; if (p == null || (bool?)p[key.Contains("shoutoutClip") ? "clip" : "current"]?["visible"] == true) return true; } catch { return true; } } return false; }
    private string RuleEventId(string value) { using (var hash = SHA256.Create()) return BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(value))).Replace("-", ""); }

    private JObject Payload() { string raw = Read(); if (raw == "") return new JObject(); JObject payload = (JObject)JObject.Parse(raw)["payload"]; if (payload == null || (int?)payload["schemaVersion"] > 2 || (int?)payload["chatRulesProtocol"] > 1) throw new Exception("Unsupported Walk Ons state; restore its backup."); return payload; }
    private string Read() { return CPH.GetGlobalVar<string>(StateKey, true) ?? ""; }
    private bool Write(JObject payload, string error = "")
    {
        payload["moduleVersion"] = "3.1.0";
        payload["chatRulesProtocol"] = 1;
        EnsureRuleConfig(payload);
        if (payload["config"]["rules"] == null) payload["config"]["rules"] = new JObject();
        if (payload["chatRulesSession"] == null) payload["chatRulesSession"] = NewRuleSession();
        payload["expectedRules"] = RulesVersion(payload);
        payload["rulesCount"] = ((JObject)payload["config"]["rules"]).Count;
        payload["rulesUsedCount"] = ((JObject)payload["chatRulesSession"]["used"]).Count;
        payload["rulesPendingCount"] = ((JObject)payload["chatRulesSession"]["pending"]).Count;
        payload["lastError"] = error;
        long revision = 1; try { revision = ((long?)JObject.Parse(Read())["revision"] ?? 0) + 1; } catch {}
        JObject envelope = new JObject { ["schemaVersion"] = 1, ["feature"] = "walkOns", ["type"] = "state", ["revision"] = revision, ["payload"] = payload };
        string json = envelope.ToString(Formatting.None); CPH.SetGlobalVar(StateKey, json, true); try { CPH.WebsocketBroadcastJson(json); } catch {}
        return true;
    }
    private JToken Parse(string raw) { if (String.IsNullOrWhiteSpace(raw)) return new JArray(); try { return JToken.Parse(raw); } catch { return new JArray(); } }
    private bool Contains(JArray items, string login) { foreach (JToken item in items) if (Login((string)item) == login) return true; return false; }
    private string Arg(string key) { try { return args.ContainsKey(key) && args[key] != null ? args[key].ToString().Trim() : ""; } catch { return ""; } }
    private string Login(string value) { return Regex.Replace((value ?? "").Trim().TrimStart('@').ToLowerInvariant(), "[^a-z0-9_]", ""); }
    private string Id(string value) { return Regex.Replace((value ?? "").Trim().ToLowerInvariant(), "[^a-z0-9_-]", ""); }
    private string Limit(string value, int maximum) { value = (value ?? "").Trim(); return value.Length <= maximum ? value : value.Substring(0, maximum); }
    private double Clamp(double value, double minimum, double maximum) { return Math.Max(minimum, Math.Min(maximum, value)); }
    private double NumberArg(string key, double fallback) { double value; return Double.TryParse(Arg(key), NumberStyles.Any, CultureInfo.InvariantCulture, out value) ? Clamp(value, 0, 1) : fallback; }
    private bool BooleanArg(string key, bool fallback) { bool value; return Boolean.TryParse(Arg(key), out value) ? value : fallback; }
    private string Choice(string value, string[] allowed, string fallback) { foreach (string item in allowed) if (value == item) return item; return fallback; }
    private long Now() { return DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(); }
}
