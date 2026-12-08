const WebSocket = require("ws");
const crypto = require("node:crypto");

function getActions(url, timeoutMs = 2500, detailed = false) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const id = crypto.randomUUID();
    const timer = setTimeout(() => {
      socket.terminate();
      reject(new Error("Streamer.bot did not respond in time."));
    }, timeoutMs);
    let settled = false;
    const finish = (error, value) => {
      if (settled) return; settled = true;
      clearTimeout(timer);
      try { socket.close(); } catch {}
      if (error) reject(error); else resolve(value);
    };
    socket.once("open", () => socket.send(JSON.stringify({ request: "GetActions", id })));
    socket.once("error", () => finish(new Error("Streamer.bot WebSocket is unavailable.")));
    socket.on("message", (raw) => {
      let response;
      try { response = JSON.parse(raw.toString()); } catch { return; }
      if (response.id !== id) return;
      if (response.status === "error") return finish(new Error(response.error || "Streamer.bot rejected GetActions."));
      const list = response.actions || (response.data && response.data.actions) || [];
      if (!Array.isArray(list)) return finish(new Error("Streamer.bot returned an invalid action inventory."));
      const inventory = new Map();
      for (const item of list) {
        if (!item || typeof item.name !== 'string' || !item.name.trim()) continue;
        // Duplicate names cannot identify an unambiguous enabled dispatch target.
        inventory.set(item.name, { name: item.name, enabled: inventory.has(item.name) ? null : typeof item.enabled === 'boolean' ? item.enabled : null });
      }
      finish(null, detailed ? [...inventory.values()] : [...inventory.keys()]);
    });
  });
}

module.exports = { getActions };
