using System;
using System.Net.Http;
using Newtonsoft.Json.Linq;
public class CPHInline {
  string Arg(string key) { try { return args.ContainsKey(key) && args[key] != null ? args[key].ToString().Trim() : ""; } catch { return ""; } }
  string ReadVolatile(string key) { try { return CPH.GetGlobalVar<string>(key, false) ?? ""; } catch { return ""; } }
  public bool Execute() {
    CPH.SetGlobalVar("spotify.scene.bridgeProtocol", "1", false);
    string scene = Arg("obs.sceneName");
    if (String.IsNullOrWhiteSpace(scene)) scene = Arg("sceneName");
    // Connection/startup notifications have no scene argument. Read program scene after debounce.
    string token = Guid.NewGuid().ToString("N");
    CPH.SetGlobalVar("spotify.scene.pending", token, false);
    CPH.Wait(350);
    if (ReadVolatile("spotify.scene.pending") != token) return true;
    // The latest program scene wins over an event queued during connection.
    try { if (!CPH.ObsIsConnected()) return true; scene = ProgramScene(); }
    catch { return true; }
    if (String.IsNullOrWhiteSpace(scene)) return true;
    try { ForwardScene(scene); } catch (Exception ex) { CPH.LogWarn("[spotify-scenes] Companion unavailable: " + ex.Message); }
    return true;
  }
  string ProgramScene() {
    try {
      JObject response = JObject.Parse(CPH.ObsSendRaw("GetCurrentProgramScene", "{}"));
      if ((bool?)response["requestStatus"]?["result"] == false) return "";
      JObject data = response["responseData"] as JObject ?? response["data"] as JObject ?? response;
      string scene = (string)data["currentProgramSceneName"];
      if (!String.IsNullOrWhiteSpace(scene)) return scene;
    } catch { }
    return CPH.ObsGetCurrentScene();
  }
  protected virtual void ForwardScene(string scene) {
      using (var client = new HttpClient()) {
        client.Timeout = TimeSpan.FromSeconds(12);
        string url = "http://127.0.0.1:3127/api/spotify/scene?scene=" + Uri.EscapeDataString(scene);
        var response = client.GetAsync(url).GetAwaiter().GetResult();
        if (!response.IsSuccessStatusCode) CPH.LogWarn("[spotify-scenes] Companion returned HTTP " + (int)response.StatusCode + " for scene '" + scene + "'.");
      }
  }
}
