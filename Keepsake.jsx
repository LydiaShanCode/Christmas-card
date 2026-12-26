import { usesTexturedInk } from "./embroidered";
import React, { useState, useEffect } from "react";
import { Download, RotateCcw } from "lucide-react";
import { AnimatedIcon, Button, IconButton } from "./base";
import { W, H, render } from "./render";
import { isGame } from "./games";
import { gameArtwork } from "./Flight";

function canvas(w, h) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el;
}

async function record(doc, motif) {
  const { createCard } = await import("./pearlGL");
  const output = canvas(864, 1080);
  const ctx = output.getContext("2d", { willReadFrequently: true });
  const { receiptScene } = await import("./receiptScene");
  const scene = await receiptScene(ctx, doc, motif);
  const art = canvas(W, H),
    surface = canvas(560, 700);
  const parent = document.createElement("div");
  parent.append(surface);
  const { m, pages } = doc;
  const gpu = [2, 4, 5, 7].includes(m)
    ? createCard(surface, () => {}, m, art, m === 2 ? doc.ornateMetal : doc.carved, 560, m === 7 && doc.scalloped)
    : null;
  let stream;
  try {
    const photos = [];
    if (m === 4)
      for (const page of pages) {
        const photo = page.findLast((item) => item.kind === "Photo");
        if (photo) {
          const image = new Image();
          image.src = photo.photo;
          await image.decode();
          photos.push(image);
        } else photos.push(null);
      }
    let side = -1;
    // WebGL rendering can take longer than a capture frame. Prepare the turn
    // before starting MediaRecorder, reusing the two resting poses for holds.
    const poses = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const progress = i / steps;
      const turn = Math.PI * (0.5 - 0.5 * Math.cos(progress * Math.PI));
      const next = turn >= Math.PI / 2 ? 1 : 0;
      if (side !== next) {
        side = next;
        gpu?.game(null);
        render(art, doc, side, 0, 1, 0, null, gpu);
        for (const layer of pages[side].filter(isGame)) {
          const game = gameArtwork(layer, m, doc.palette[m], gpu, usesTexturedInk(doc));
          if (!gpu) {
            const c = art.getContext("2d");
            c.save();
            c.translate(layer.x, layer.y);
            c.rotate((layer.rot * Math.PI) / 180);
            c.scale(layer.s, layer.s);
            c.drawImage(game, -600, -320, 1200, 640);
            c.restore();
          }
        }
      }
      const angle = side ? Math.PI - turn : -turn;

      gpu?.rotate(angle, {
        drift: 0,
        rise: 0,
        height: 0,
        twist: 0,
        pitch: 0.055 * Math.sin(turn),
        roll: -0.045 * Math.sin(turn),
      });
      const pose = canvas(560, 700);
      pose.getContext("2d", { willReadFrequently: true }).drawImage(gpu ? surface : art, 0, 0, 560, 700);
      poses.push({ pose, side, angle });
      if (i % 4 === 0) await new Promise(requestAnimationFrame);
    }
    function draw(t) {
      const progress = Math.min(1, Math.max(0, (t - 5.75) / 1.25));
      const { pose, side, angle } = poses[Math.round(progress * steps)];
      scene(t, () => {
        const photo = photos[side] || photos[1 - side];
        if (photo) {
          ctx.save();
          ctx.translate(33, -18);
          ctx.rotate(0.045);
          ctx.fillStyle = "#fff";
          ctx.fillRect(-366, -458, 732, 916);
          ctx.shadowColor = "transparent";
          const edge = Math.min(photo.width, photo.height);
          ctx.drawImage(
            photo,
            (photo.width - edge) / 2,
            (photo.height - edge) / 2,
            edge,
            edge,
            -340,
            -430,
            680,
            680,
          );
          ctx.restore();
        }
        if (!gpu) ctx.scale(Math.cos(angle), 1);
        ctx.drawImage(pose, -368, -460, 736, 920);
      });
    }
    draw(0);
    stream = output.captureStream(24);
    const mimeType = [
      "video/mp4;codecs=avc1.42E01F",
      "video/webm;codecs=vp9",
      "video/webm",
      "video/mp4",
    ].find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 4500000,
    });
    const chunks = [];
    return await new Promise((resolve, reject) => {
      let frame;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        cancelAnimationFrame(frame);
        reject(Error("Recording failed"));
      };
      recorder.onstop = () =>
        chunks.length
          ? resolve(new Blob(chunks, { type: recorder.mimeType }))
          : reject(Error("Empty recording"));
      recorder.start();
      const start = performance.now();
      let previous = -1;
      function tick(now) {
        try {
          const t = (now - start) / 1000;
          const index = Math.floor(t * 24);
          if (index !== previous) draw(t);
          previous = index;
          if (t < 11) frame = requestAnimationFrame(tick);
          else recorder.stop();
        } catch (e) {
          reject(e);
        }
      }
      frame = requestAnimationFrame(tick);
    });
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
    gpu?.dispose();
  }
}
export function Keepsake({ doc, motif, ready, onReplay, waiting }) {
  const [busy, setBusy] = useState(false);
  const [failed, fail] = useState(false);
  const [video, setVideo] = useState(null);
  const label = busy
    ? "Creating video…"
    : failed
      ? "Retry download"
      : "Save video";
  useEffect(
    () => () => {
      if (video) URL.revokeObjectURL(video.url);
    },
    [video],
  );
  async function download() {
    setBusy(true);
    fail(false);
    try {
      let file = video;
      if (!file) {
        const blob = await record(doc, motif);
        file = {
          url: URL.createObjectURL(blob),
          name:
            "Christmas-card." + (blob.type.includes("mp4") ? "mp4" : "webm"),
        };
        setVideo(file);
      }
      const a = document.createElement("a");
      a.href = file.url;
      a.download = file.name;
      a.click();
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="keepsake" data-waiting={waiting || undefined} role="group" aria-label="Card actions">
      <IconButton variant="secondary" label="Replay" title="Replay" disabled={busy} onClick={onReplay}>
        <RotateCcw className="desktop-replay" />
        <svg className="mobile-action" aria-hidden="true" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-6 9 6v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M3 9l9 6 9-6" />
        </svg>
        <span className="mobile-action">Replay</span>
      </IconButton>
      {window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && (
        <Button variant="secondary" icon={<Download aria-hidden="true" />} disabled={!ready || busy} aria-busy={busy}
          onClick={download}>
          {label}
        </Button>
      )}
      <IconButton variant="secondary" label="Create card" title="Create card"
        onClick={() => location.assign("/")}>
        <AnimatedIcon name="add-card" />
        <span className="mobile-action">Create card</span>
      </IconButton>
      {failed && <small role="alert">Download failed. Try again.</small>}
    </div>
  );
}
