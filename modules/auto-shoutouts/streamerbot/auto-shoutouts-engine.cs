using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

public class CPHInline
{
 bool SendModuleChat(){CPH.SetArgument("companionChatOperation","send");return CPH.RunAction("Auto Shoutouts - Send Chat",true);}

    const string PrivateKey = "autoShoutouts.private.state", PublicKey = "portable.autoShoutouts.state";
    const string Followed = "autoShoutoutFollowedLogins", Manual = "autoShoutoutManualLogins", Excluded = "autoShoutoutExcludedLogins", Session = "autoShoutoutSessionLogins";
    static readonly object Gate = new object();
    static readonly Random Random = new Random();
    string Arg(string key) { object v; return args.TryGetValue(key, out v) && v != null ? v.ToString().Trim() : ""; }
    string Login(string value) { value = (value ?? "").Trim().TrimStart('@').ToLowerInvariant(); if (!Regex.IsMatch(value, "^[a-z0-9_]{1,25}$")) throw new Exception("Enter a Twitch login, without a URL or spaces."); return value; }
    List<string> List(string key, bool persisted = true) { var values = CPH.GetGlobalVar<List<string>>(key, persisted) ?? new List<string>(); return values.Select(v => (v ?? "").Trim().ToLowerInvariant()).Where(v => v != "").Distinct(StringComparer.OrdinalIgnoreCase).OrderBy(v => v, StringComparer.Ordinal).ToList(); }
    JObject Read() { string raw = CPH.GetGlobalVar<string>(PrivateKey, true); if (String.IsNullOrWhiteSpace(raw)) return new JObject { ["schemaVersion"] = 1, ["config"] = Defaults(), ["results"] = new JObject() }; var root = JObject.Parse(raw); if ((int?)root["schemaVersion"] != 1 || !(root["results"] is JObject)) throw new Exception("Unsupported Auto Shoutouts state. Restore a private backup."); Validate((JObject)root["config"]); return root; }
    void Save(JObject root) { CPH.SetGlobalVar(PrivateKey, root.ToString(Formatting.None), true); }
    JObject Defaults() { return new JObject { ["enabled"] = false, ["includeFollowed"] = true, ["includeManual"] = true, ["ignoreCommands"] = true, ["commandPrefix"] = "!", ["text"] = true, ["ai"] = false, ["official"] = false, ["clip"] = false, ["maxClipSeconds"] = 60, ["template"] = "Oh hey, {display} is here! Please check them out at {url} and give them a follow." }; }
    void Validate(JObject c) {
        if (c == null || !c.Properties().Select(p => p.Name).OrderBy(x => x).SequenceEqual(Defaults().Properties().Select(p => p.Name).OrderBy(x => x))) throw new Exception("Unsupported settings fields.");
        foreach (string key in new[] { "enabled", "includeFollowed", "includeManual", "ignoreCommands", "text", "ai", "official", "clip" }) if (c[key].Type != JTokenType.Boolean) throw new Exception("Invalid setting: " + key);
        if (c["maxClipSeconds"].Type != JTokenType.Integer || (int)c["maxClipSeconds"] < 1 || (int)c["maxClipSeconds"] > 60) throw new Exception("Clip limit must be 1–60 whole seconds.");
        if (c["commandPrefix"].Type != JTokenType.String || ((string)c["commandPrefix"]).Length < 1 || ((string)c["commandPrefix"]).Length > 8) throw new Exception("Use a command prefix of 1–8 characters.");
        if (c["template"].Type != JTokenType.String || String.IsNullOrWhiteSpace((string)c["template"]) || ((string)c["template"]).Length > 350 || ((string)c["template"]).Any(Char.IsControl)) throw new Exception("Use a single-line message template up to 350 characters.");
        string template = Regex.Replace((string)c["template"], "\\{(display|login|url)\\}", ""); if (template.Contains("{") || template.Contains("}")) throw new Exception("Supported placeholders: {display}, {login}, {url}.");
        if ((bool)c["enabled"] && (!(bool)c["includeFollowed"] && !(bool)c["includeManual"] || !(bool)c["text"] && !(bool)c["official"] && !(bool)c["clip"])) throw new Exception("Choose a source list and at least one shoutout effect.");
    }
    string Version(JObject root) { string value = root["config"].ToString(Formatting.None) + "|" + String.Join(",", List(Followed)) + "|" + String.Join(",", List(Manual)) + "|" + String.Join(",", List(Excluded)); using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(value))).Replace("-", "").ToLowerInvariant(); }
    void Expect(JObject root) { if (Arg("expected") != Version(root)) throw new Exception("Settings or shared lists changed. Reload before saving; your draft is retained."); }
    void Result(JObject root, string request, string status, string message = "") { var r = (JObject)root["results"]; r[request] = new JObject { ["status"] = status, ["error"] = message }; while (r.Count > 128) r.Properties().First().Remove(); root["lastStatus"] = message == "" ? status : message; }
    string ClipProblem() {
        foreach(string action in new[]{"Shoutout Clips - Engine","Shoutout Clips - Play","Shoutout Clips - Renderer"}) if(!CPH.ActionExists(action))return "Import current Shoutout Clips actions before clip playback.";
        try { var envelope=JObject.Parse(CPH.GetGlobalVar<string>("portable.shoutoutClip.state",true)??"{}"); if((int?)envelope["schemaVersion"]!=1 || (string)envelope["feature"]!="shoutoutClip" || (int?)envelope["payload"]?["rendererProtocol"]!=1)return "Initialize updated Shoutout Clips actions before clip playback."; }
        catch { return "Shoutout Clips readiness is unverified; check its status."; }
        return "";
    }
    void Publish(JObject root) {
        var c = (JObject)root["config"]; var f = List(Followed); var m = List(Manual); var e = List(Excluded); var session = List(Session, false);
        var p = new JObject { ["moduleVersion"] = "1.3.0", ["effectAvailabilityProtocol"] = 1, ["clipProblem"] = ClipProblem(), ["phoneDeckVersion"] = 1, ["enabled"] = c["enabled"], ["config"] = c.DeepClone(), ["expected"] = Version(root), ["followed"] = JArray.FromObject(f), ["manual"] = JArray.FromObject(m), ["excluded"] = JArray.FromObject(e), ["followedCount"] = f.Count, ["manualCount"] = m.Count, ["excludedCount"] = e.Count, ["sessionCount"] = session.Count, ["lastSyncUtc"] = CPH.GetGlobalVar<string>("autoShoutoutLastSyncUtc", true) ?? "", ["lastStatus"] = root["lastStatus"] ?? "Ready", ["phoneDeckResults"] = root["results"].DeepClone() };
        long revision = 0; string old = CPH.GetGlobalVar<string>(PublicKey, true); if (!String.IsNullOrWhiteSpace(old)) revision = (long?)JObject.Parse(old)["revision"] ?? 0;
        var envelope = new JObject { ["schemaVersion"] = 1, ["feature"] = "autoShoutout", ["type"] = "state", ["revision"] = revision + 1, ["payload"] = p };
        CPH.SetGlobalVar(PublicKey, envelope.ToString(Formatting.None), true); try { CPH.WebsocketBroadcastJson(envelope.ToString(Formatting.None)); } catch { }
    }
    bool IsModerator() { string user = Arg("userId"); return user != "" && (user == CPH.TwitchGetBroadcaster().UserId || Arg("isModerator").Equals("true", StringComparison.OrdinalIgnoreCase)); }
    public bool Execute() {
        lock (Gate) {
            JObject root = null; string request = Arg("requestId"); bool claimed = false;
            try {
                root = Read(); string mode = Arg("autoShoutoutMode").ToLowerInvariant();
                if (mode == "initialize" || mode == "health") { Publish(root); return true; }
                if (mode == "chat") return Chat(root);
                bool command = mode.StartsWith("command ", StringComparison.Ordinal); if (command) { if (!IsModerator()) throw new Exception("Broadcaster or moderator required."); mode = mode.Substring(8); }
                Guid guid; if (request == "") request = Guid.NewGuid().ToString(); if (!Guid.TryParse(request, out guid)) throw new Exception("Invalid request identity."); request = guid.ToString();
                if (root["results"][request] != null) { Publish(root); return true; }
                if (mode == "configure") { Expect(root); JObject c = JObject.Parse(Arg("config")); Validate(c); root["config"] = c; }
                else if (mode == "enable" || mode == "disable") { root["config"]["enabled"] = mode == "enable"; Validate((JObject)root["config"]); }
                else if (mode == "list") { if (command) CommandFeedback("Followed: " + String.Join(", ", List(Followed)) + "; manual: " + String.Join(", ", List(Manual)) + "; excluded: " + String.Join(", ", List(Excluded))); Publish(root); return true; }
                else if (mode == "reset session") { if (Arg("confirmed") != "True" && Arg("confirmed") != "true") throw new Exception("Confirm clearing session eligibility."); Result(root, request, "unknown", "Session reset in progress; no automatic retry."); Save(root); claimed = true; CPH.SetGlobalVar(Session, new List<string>(), false); }
                else if (new[] { "add", "remove", "exclude", "unexclude" }.Contains(mode)) {
                    if (!command) Expect(root); string login = Login(command ? Arg("rawInput").Split(' ')[0] : Arg("login")); string key = mode == "add" || mode == "remove" ? Manual : Excluded; var list = List(key); bool add = mode == "add" || mode == "exclude"; list.RemoveAll(v => String.Equals(v, login, StringComparison.OrdinalIgnoreCase)); if (add) list.Add(login); list.Sort(StringComparer.Ordinal); Result(root, request, "unknown", "List change in progress; no automatic retry."); Save(root); claimed = true; CPH.SetGlobalVar(key, list, true);
                }
                else if (mode == "sync follows") { Result(root, request, "unknown", "Follow refresh in progress; no automatic retry."); Save(root); claimed = true; SyncFollows(); }
                else throw new Exception("Unknown Auto Shoutouts operation.");
                Result(root, request, "completed"); Save(root); Publish(root); if (command) CommandFeedback("Auto Shoutouts: " + mode + " completed."); return true;
            } catch (Exception ex) {
                CPH.LogWarn("[auto-shoutouts] " + ex.Message);
                try { root = Read(); if (request != "" && root["results"][request] == null || claimed) { Result(root, request, claimed ? "unknown" : "failed", ex.Message); Save(root); } Publish(root); } catch { }
                return false;
            }
        }
    }
    void CommandFeedback(string message) { CPH.SetArgument("chatMessage", message.Length > 490 ? message.Substring(0, 487) + "..." : message); CPH.SetArgument("chatReplyId", ""); CPH.SetArgument("chatIsReply", false); CPH.SetArgument("chatTargets", "twitch"); SendModuleChat(); }
    bool Chat(JObject root) {
        var c = (JObject)root["config"]; if (!(bool)c["enabled"]) return true;
        string value = Arg("userName"); if (value == "") value = Arg("user"); string login; try { login = Login(value); } catch { return true; }
        var broadcaster = CPH.TwitchGetBroadcaster(); if (broadcaster == null || String.Equals(login, broadcaster.UserLogin, StringComparison.OrdinalIgnoreCase) || Arg("isInternal").Equals("true", StringComparison.OrdinalIgnoreCase)) return true;
        var bot = CPH.TwitchGetBot(); if (bot != null && String.Equals(login, bot.UserLogin, StringComparison.OrdinalIgnoreCase)) return true;
        if ((bool)c["ignoreCommands"] && Arg("message").StartsWith((string)c["commandPrefix"], StringComparison.Ordinal)) return true;
        if (List(Excluded).Contains(login) || !((bool)c["includeFollowed"] && List(Followed).Contains(login) || (bool)c["includeManual"] && List(Manual).Contains(login))) return true;
        var session = List(Session, false); if (session.Contains(login)) return true;
        string messageId = Arg("msgId"); if (messageId == "") messageId = Arg("messageId");
        string request; using (var sha = SHA256.Create()) request = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(messageId == "" ? Guid.NewGuid().ToString() : "chat:" + messageId))).Replace("-", "");
        if (root["results"][request] != null) return true;
        Result(root, request, "unknown", "Shoutout claimed; delivery not confirmed."); Save(root); session.Add(login); CPH.SetGlobalVar(Session, session, false);
        var failures = new List<string>(); string display = Arg("user"); if (String.IsNullOrWhiteSpace(display) || display.Length > 50 || display.Any(Char.IsControl)) display = login;
        if ((bool)c["text"]) try { string text = ((string)c["template"]).Replace("{display}", display).Replace("{login}", login).Replace("{url}", "https://twitch.tv/" + login); if ((bool)c["ai"]) text = Generated(login, display, text); if (text.Length > 500) text = text.Substring(0, 500); CPH.SetArgument("chatMessage", text); CPH.SetArgument("chatReplyId", ""); CPH.SetArgument("chatReplyUser", ""); CPH.SetArgument("chatIsReply", false); CPH.SetArgument("chatTargets", "all"); if (!SendModuleChat()) failures.Add("Selected chat delivery unavailable; check outgoing chat settings"); } catch { failures.Add("Chat delivery unconfirmed"); }
        if ((bool)c["official"]) try { if (!CPH.TwitchSendShoutoutByLogin(login)) failures.Add("Official shoutout rejected (check Twitch cooldown/live state)"); } catch { failures.Add("Official shoutout unconfirmed"); }
        if ((bool)c["clip"]) try { PlayClip(login, (int)c["maxClipSeconds"]); } catch (Exception ex) { failures.Add(ex.Message); }
        Result(root, request, failures.Count == 0 ? "completed" : "unknown", failures.Count == 0 ? "Shoutout requested" : String.Join("; ", failures)); Save(root); Publish(root); return true;
    }
    void PlayClip(string login, int maxSeconds) {
        string problem=ClipProblem();if(problem!="")throw new Exception(problem);
        foreach (string key in new[] { "portable.video.state", "portable.shoutoutClip.state" }) { string raw = CPH.GetGlobalVar<string>(key, true); if (!String.IsNullOrWhiteSpace(raw)) { var p = JObject.Parse(raw)["payload"]; if ((bool?)(p?[key.Contains("video") ? "current" : "clip"]?["visible"]) == true) throw new Exception("Clip skipped: another player is active"); } }
        var clips = CPH.GetClipsForUser(login, DateTime.UtcNow.AddYears(-20), DateTime.UtcNow, 20, true);
        if (clips == null || clips.Count == 0) clips = CPH.GetClipsForUser(login, DateTime.UtcNow.AddDays(-90), DateTime.UtcNow, 20, null);
        var pool = clips == null ? null : clips.Where(v => !String.IsNullOrWhiteSpace(v.Id) && v.Duration > 0 && v.Duration <= maxSeconds).ToList();
        if (pool == null || pool.Count == 0) throw new Exception("No eligible clips within the duration limit");
        var clip = pool[Random.Next(pool.Count)]; CPH.SetArgument("clipId", clip.Id); CPH.SetArgument("channel", login); CPH.SetArgument("title", clip.Title ?? ""); CPH.SetArgument("durationMs", (int)Math.Ceiling(clip.Duration * 1000)); CPH.SetArgument("requestId", Guid.NewGuid().ToString());
        if (!CPH.RunAction("Shoutout Clips - Play", true)) throw new Exception("Clip request unconfirmed");
    }
    string Generated(string login, string display, string fallback) {
        try { using (var handler = new HttpClientHandler { AllowAutoRedirect = false }) using (var client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(8), MaxResponseContentBufferSize = 65536 }) {
            using (var statusResponse = client.GetAsync("http://127.0.0.1:3145/api/ai/status").GetAwaiter().GetResult()) { if (!statusResponse.IsSuccessStatusCode) return fallback; var status = JObject.Parse(statusResponse.Content.ReadAsStringAsync().GetAwaiter().GetResult()); if ((bool?)status["enabled"] != true || (bool?)status["backendAvailable"] != true) return fallback; }
            var body = new JObject { ["moustache"] = new JObject { ["targetUser"] = new JObject { ["user"] = display, ["name"] = login }, ["target"] = new JObject(), ["targetTwitchLink"] = "https://twitch.tv/" + login, ["categoryName"] = "" } };
            using (var content = new StringContent(body.ToString(Formatting.None), Encoding.UTF8, "application/json")) using (var response = client.PostAsync("http://127.0.0.1:3145/api/warmgeneration/shoutout", content).GetAwaiter().GetResult()) { if (!response.IsSuccessStatusCode) return fallback; string text = response.Content.ReadAsStringAsync().GetAwaiter().GetResult().Trim(); return text.Length > 0 && text.Length <= 500 && !text.Any(Char.IsControl) ? text : fallback; }
        } } catch { return fallback; }
    }
    protected virtual JObject FollowPage(string userId, string cursor) {
        using (var handler = new HttpClientHandler { AllowAutoRedirect = false }) using (var client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(10), MaxResponseContentBufferSize = 1048576 }) {
            string token = CPH.TwitchOAuthToken, clientId = CPH.TwitchClientId; if (String.IsNullOrWhiteSpace(token) || String.IsNullOrWhiteSpace(clientId)) throw new Exception("Connect the Twitch broadcaster account first.");
            client.DefaultRequestHeaders.Add("Client-Id", clientId); client.DefaultRequestHeaders.Add("Authorization", "Bearer " + token.Replace("oauth:", ""));
            string url = "https://api.twitch.tv/helix/channels/followed?user_id=" + Uri.EscapeDataString(userId) + "&first=100" + (cursor == "" ? "" : "&after=" + Uri.EscapeDataString(cursor));
            using (var response = client.GetAsync(url).GetAwaiter().GetResult()) { if (!response.IsSuccessStatusCode) throw new Exception("Follow refresh rejected by Twitch. Check account permissions; previous list retained."); return JObject.Parse(response.Content.ReadAsStringAsync().GetAwaiter().GetResult()); }
        }
    }
    void SyncFollows() {
        var broadcaster = CPH.TwitchGetBroadcaster(); if (broadcaster == null || String.IsNullOrWhiteSpace(broadcaster.UserId)) throw new Exception("Connect the Twitch broadcaster account first.");
        var follows = new HashSet<string>(); var cursors = new HashSet<string>(); string cursor = ""; var deadline = DateTime.UtcNow.AddSeconds(45);
        for (int page = 0; page < 50; page++) {
            if (DateTime.UtcNow > deadline) throw new Exception("Follow refresh timed out; previous list retained.");
            JObject response = FollowPage(broadcaster.UserId, cursor); var data = response["data"] as JArray; if (data == null) throw new Exception("Invalid followed-channel response; previous list retained.");
            foreach (var item in data) follows.Add(Login((string)item["broadcaster_login"])); cursor = (string)response["pagination"]?["cursor"] ?? "";
            if (cursor == "") { CPH.SetGlobalVar(Followed, follows.OrderBy(v => v, StringComparer.Ordinal).ToList(), true); CPH.SetGlobalVar("autoShoutoutLastSyncUtc", DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture), true); return; }
            if (!cursors.Add(cursor)) throw new Exception("Repeated follow cursor; previous list retained.");
        }
        throw new Exception("Follow refresh limit reached; previous list retained.");
    }
}
