"use strict";
const transport = StreamingTransport.create(), box = document.getElementById("player"), title = document.getElementById("title");
let video=document.querySelector("video");
let active = null, stopSent = null;
const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value)));
function hide() { box.style.display = "none"; video.onended=null;video.onerror=null;video.pause(); video.removeAttribute("src"); video.load(); active = null; }
function stop(startedAtMs, error = "") { if (!startedAtMs || stopSent === startedAtMs) return; stopSent = startedAtMs; owner.complete(error); }
function render(payload) {
  const current = payload.current || {}, p = current.presentation || payload.config?.presentation || {};
  if (!current.visible || !current.src || !transport.getHealth().connected) { hide(); return; }
  if(active!==current.startedAtMs){const next=document.createElement("video");next.playsInline=true;video.replaceWith(next);video=next;}
  const anchor = p.anchor || "center", x = anchor.includes("left") ? 0 : anchor.includes("right") ? 100 : 50, y = anchor.includes("top") ? 0 : anchor.includes("bottom") ? 100 : 50;
  box.style.display = "flex"; box.style.left = (x + Number(p.offsetXPercent || 0)) + "%"; box.style.top = (y + Number(p.offsetYPercent || 0)) + "%"; box.style.transform = `translate(${-x}%,${-y}%)`; box.style.width = clamp(p.widthPercent ?? 50, 10, 100) + "%"; box.style.height = "auto";
  video.style.aspectRatio = p.aspectRatio === "source" ? "auto" : (p.aspectRatio || "16:9").replace(":", "/"); video.style.objectFit = current.fit || p.fit || "contain";
  if (current.width != null) { box.style.width = Number(current.width) + "px"; box.style.height = Number(current.height || 0) > 0 ? Number(current.height) + "px" : "auto"; box.style.left = Number(current.x || 0) + "px"; box.style.top = Number(current.y || 0) + "px"; box.style.transform = "none"; }
  title.textContent = current.title || ""; title.style.display = current.title ? "block" : "none"; title.style.order = p.titlePosition === "top" ? "-1" : "1"; title.style.fontSize = clamp(p.titleSize || 24, 12, 72) + "px"; title.style.color = p.titleColour || "#f8fbff";
  const colour = /^#[a-f0-9]{6}$/i.test(p.titleBackground || "") ? p.titleBackground : "#000000"; title.style.background = colour + Math.round(clamp(p.titleOpacityPercent ?? 68, 0, 100) * 2.55).toString(16).padStart(2, "0");
  video.volume = clamp(current.volume ?? 1, 0, 1); video.muted = !!current.muted; video.loop = !!current.loop;
  if (active !== current.startedAtMs) { active = current.startedAtMs; stopSent = null; video.src = current.src; const start=active,node=video,request={...current};node.onended=()=>{if(node===video&&owner.isOwner(request))stop(start);};node.onerror=()=>{if(node===video&&owner.isOwner(request))stop(start,"Media failed to load.");};video.play().catch(()=>{if(node===video&&owner.isOwner(request))stop(start,"Browser playback failed.");}); }
}
const owner=MediaRendererOwner.create({transport,feature:"video",field:"current",silence:hide,play:render,update:render});
transport.subscribe("video", event=>owner.accept(event.payload));
transport.subscribe("connection", (health) => { if (!health.connected) hide(); });

transport.connect(); window.addEventListener("pagehide", () => { owner.close();hide(); transport.close(); });
