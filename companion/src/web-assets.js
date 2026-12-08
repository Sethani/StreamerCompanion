const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".mp4": "video/mp4", ".webm": "video/webm", ".m4v": "video/mp4", ".mov": "video/quicktime", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".m4a": "audio/mp4" };
const MEDIA = {
  video: { extensions: [".mp4", ".webm", ".m4v", ".mov"], description: "video" },
  audio: { extensions: [".mp3", ".wav", ".ogg", ".m4a"], description: "audio" }
};

function inside(root, relative) {
  if (typeof relative !== "string" || !relative || relative.includes("\\") || /[\x00-\x1f:]/.test(relative) || relative.split("/").some((part) => !part || part === "." || part === ".." || /[. ]$/.test(part))) throw Object.assign(new Error("Invalid asset path."), { statusCode: 400 });
  const resolved = path.resolve(root, relative);
  const base = path.resolve(root) + path.sep;
  if (!resolved.startsWith(base)) throw Object.assign(new Error("Invalid asset path."), { statusCode: 400 });
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) throw Object.assign(new Error("Asset not found."), { statusCode: 404 });
  if (!fs.realpathSync(resolved).startsWith(fs.realpathSync(root) + path.sep)) throw Object.assign(new Error("Asset outside module root."), { statusCode: 400 });
  return resolved;
}

function sendFile(request, response, file) {
  const size = fs.statSync(file).size;
  const headers = { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  let start = 0, end = size - 1, status = 200;
  if (request.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
    if (!match || !size || (!match[1] && !match[2])) { response.writeHead(416, { ...headers, "Content-Range": "bytes */" + size }); response.end(); return; }
    if (!match[1]) { start = Math.max(0, size - Number(match[2])); }
    else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) { response.writeHead(416, { ...headers, "Content-Range": "bytes */" + size }); response.end(); return; }
    status = 206; headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
  }
  headers["Content-Length"] = size ? end - start + 1 : 0;
  response.writeHead(status, headers);
  if (request.method === "HEAD" || !size) { response.end(); return; }
  const stream = fs.createReadStream(file, { start, end });
  stream.on("error", () => response.destroy()); response.on("close", () => stream.destroy()); stream.pipe(response);
}

class WebAssets {
  constructor(options) { Object.assign(this, options); }
  base(id) { return "http://127.0.0.1:" + this.port() + "/api/public/assets/" + encodeURIComponent(id); }
  mediaDirectory(id) { return path.join(this.dataDirectory, "module-data", id, "media"); }
  mediaOwner(id, visited = new Set()) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || visited.has(id)) throw new Error("Invalid media owner alias.");
    visited.add(id);
    const manifest = this.registry.readManifest(id);
    if (!manifest || !MEDIA[manifest.media?.kind]) throw new Error("This module does not accept media.");
    const owner = manifest.media.owner;
    if (!owner) return id;
    const target = this.registry.readManifest(owner);
    if (!target || target.media?.kind !== manifest.media.kind) throw new Error("Install " + owner + " to manage this media.");
    return this.mediaOwner(owner, visited);
  }
  index(id) { try { return JSON.parse(fs.readFileSync(path.join(this.mediaDirectory(id), "index.json"), "utf8")); } catch (_) { return []; } }
  listMedia(id) { const owner = this.mediaOwner(id); return this.index(owner).map((item) => ({ ...item, src: "http://127.0.0.1:" + this.port() + "/api/public/media/" + encodeURIComponent(owner) + "/" + encodeURIComponent(item.filename), enabled: true })); }
  copyAliasedMedia(id) {
    const owner = this.mediaOwner(id);
    if (owner === id) throw new Error("A media alias is required for migration.");
    const source = this.mediaDirectory(id), target = this.mediaDirectory(owner), entries = this.index(id), existing = this.index(owner);
    if (!Array.isArray(entries) || !Array.isArray(existing)) throw new Error("Invalid media inventory.");
    const dataRoot = fs.realpathSync(this.dataDirectory) + path.sep;
    for (const directory of [source, target]) {
      for (let component = path.resolve(directory); component !== path.resolve(this.dataDirectory); component = path.dirname(component)) {
        if (fs.existsSync(component) && (fs.lstatSync(component).isSymbolicLink() || !fs.realpathSync(component).startsWith(dataRoot))) throw new Error("Media migration cannot follow links.");
        if (path.dirname(component) === component) throw new Error("Invalid data directory.");
      }
    }
    const extensions = MEDIA[this.registry.readManifest(owner).media.kind].extensions;
    const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    // Validate the entire copy plan before creating or changing any destination files.
    const plan = [], seen = new Set();
    for (const entry of entries) {
      if (!entry || !/^[a-f0-9-]{36}$/i.test(entry.id) || seen.has(entry.id) || !extensions.some(ext => entry.filename === entry.id + ext)) throw new Error("Invalid legacy media inventory.");
      seen.add(entry.id);
      const file = inside(source, entry.filename), hash = digest(file);
      const collision = existing.find(item => item.id === entry.id || item.filename === entry.filename);
      if (collision && (JSON.stringify(collision) !== JSON.stringify(entry) || digest(inside(target, entry.filename)) !== hash)) throw new Error("Media migration collision; original files retained.");
      if (!collision && fs.existsSync(path.join(target, entry.filename))) throw new Error("Unregistered destination file; original files retained.");
      plan.push({ entry, file, hash, collision });
    }
    fs.mkdirSync(target, { recursive: true });
    if (!fs.realpathSync(target).startsWith(dataRoot)) throw new Error("Invalid media migration destination.");
    const created = [], temporary = path.join(target, 'index.migration.tmp');
    if (fs.existsSync(temporary)) throw new Error("An unfinished media migration needs inspection.");
    try {
      for (const item of plan) if (!item.collision) {
        const destination = path.join(target, item.entry.filename);
        fs.copyFileSync(item.file, destination, fs.constants.COPYFILE_EXCL); created.push(destination);
        if (digest(destination) !== item.hash) throw new Error("Media copy verification failed.");
      }
      fs.writeFileSync(temporary, JSON.stringify([...existing, ...plan.filter(item => !item.collision).map(item => item.entry)], null, 2), { flag: 'wx' });
      fs.renameSync(temporary, path.join(target, 'index.json'));
    } catch (error) { for (const file of created) fs.rmSync(file, { force: true }); fs.rmSync(temporary, { force: true }); throw error; }
    return { owner, files: plan.length, copied: created.length };
  }
  importMedia(id, files) {
    id = this.mediaOwner(id);
    const manifest = this.registry.readManifest(id);
    const media = MEDIA[manifest?.media?.kind];
    if (!media) throw new Error("This module does not accept media.");
    if (!Array.isArray(files) || !files.length) throw new Error("Choose a supported " + media.description + " file.");
    for (const file of files) if (!media.extensions.includes(path.extname(file).toLowerCase()) || !fs.statSync(file).isFile()) throw new Error("Choose a supported " + media.description + " file.");
    const directory = this.mediaDirectory(id); fs.mkdirSync(directory, { recursive: true });
    const entries = this.index(id);
    const created = [];
    try { for (const file of files) {
      const extension = path.extname(file).toLowerCase();
      if (!media.extensions.includes(extension) || !fs.statSync(file).isFile()) throw new Error("Choose a supported " + media.description + " file.");
      const mediaId = crypto.randomUUID(); const filename = mediaId + extension;
      fs.copyFileSync(file, path.join(directory, filename));
      created.push(path.join(directory, filename));
      entries.push({ id: mediaId, filename, label: path.basename(file, extension), size: fs.statSync(file).size });
    }
    fs.writeFileSync(path.join(directory, "index.json.tmp"), JSON.stringify(entries, null, 2));
    fs.renameSync(path.join(directory, "index.json.tmp"), path.join(directory, "index.json"));
    } catch (error) { for (const file of created) fs.rmSync(file, { force: true }); fs.rmSync(path.join(directory, "index.json.tmp"), { force: true }); throw error; }
    return this.listMedia(id);
  }
  async handle(request, response, url) {
    // Versioned platform assets belong to the host, not to an installed Dock.
    // Keep the old URLs usable even if Dock is absent/stopped/incompatible.
    const runtime = /^\/api\/public\/runtime\/v1\/(streamerbot-transport\.js|registry\.js|styles\.css|chat-delivery\.html|chat-delivery\.js|media-owner\.js)$/.exec(url.pathname)
      || /^\/api\/public\/assets\/universal-dock\/shared\/(streamerbot-transport\.js|registry\.js|styles\.css)$/.exec(url.pathname);
    if (runtime) {
      if (!["GET", "HEAD"].includes(request.method)) { response.writeHead(405, { Allow: "GET, HEAD" }); response.end(); return true; }
      sendFile(request, response, inside(path.join(__dirname, "browser-runtime", "v1"), runtime[1]));
      return true;
    }
    const match = /^\/api\/public\/(assets|media)\/([a-z0-9][a-z0-9-]*)(?:\/(.*))?$/.exec(url.pathname);
    if (!match) return false;
    if (!["GET", "HEAD"].includes(request.method)) { response.writeHead(405); response.end(); return true; }
    const [, kind, id, encoded] = match;
    const manifest = this.registry.readManifest(id);
    if (!manifest) throw Object.assign(new Error("Module not installed."), { statusCode: 404 });
    if (kind === "media") {
      if (!MEDIA[manifest.media?.kind]) throw Object.assign(new Error("No media for this module."), { statusCode: 404 });
      if (!encoded) {
        const body = Buffer.from(JSON.stringify({ media: this.listMedia(id) }));
        response.writeHead(200, { "Content-Type": "application/json", "Content-Length": body.length, "Cache-Control": "no-store" }); response.end(request.method === "HEAD" ? undefined : body); return true;
      }
      let filename; try { filename = decodeURIComponent(encoded); } catch (_) { throw Object.assign(new Error("Invalid media path."), { statusCode: 400 }); }
      // Old links retain their registered original inventory during a coordinated migration.
      const owner = this.index(id).some((item) => item.filename === filename) ? id : this.mediaOwner(id);
      if (!this.index(owner).some((item) => item.filename === filename)) throw Object.assign(new Error("Media not found."), { statusCode: 404 });
      sendFile(request, response, inside(this.mediaDirectory(owner), filename)); return true;
    }
    if (!manifest.web) throw Object.assign(new Error("Module has no browser assets."), { statusCode: 404 });
    const state = (await this.moduleStates()).states.get(id);
    const independentSettings = !manifest.web.overlayPage && manifest.features?.some(feature => feature.id === "configuration" && !feature.modules);
    if (["broken", "incompatible"].includes(state?.state) || (state?.state === "missing-dependency" && !independentSettings)) throw Object.assign(new Error(state.problem), { statusCode: 409 });
    let relative; try { relative = decodeURIComponent(encoded || "index.html"); } catch (_) { throw Object.assign(new Error("Invalid asset path."), { statusCode: 400 }); }
    const moduleDirectory = this.registry.moduleDirectory(id);
    const root = path.join(moduleDirectory, manifest.web.root);
    if (!fs.existsSync(root)) throw Object.assign(new Error("Browser assets not found."), { statusCode: 404 });
    if (!fs.realpathSync(root).startsWith(fs.realpathSync(moduleDirectory) + path.sep)) throw Object.assign(new Error("Invalid browser asset root."), { statusCode: 400 });
    sendFile(request, response, inside(root, relative)); return true;
  }
}

module.exports = { WebAssets, inside, sendFile };
