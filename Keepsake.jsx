import React, { useState, useEffect } from "react";
import { Download } from "lucide-react";
import { Button } from "./base";
import { W, H, render } from "./render";
import { isGame } from "./games";
import { gameArtwork } from "./Flight";

function canvas(w, h) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el;
}

async function record(doc) {
  const { createCard } = await import("./pearlGL");
  const output = canvas(864, 1080);
  const ctx = output.getContext("2d");
  const art = canvas(W, H),
    surface = canvas(864, 1080);
  const parent = document.createElement("div");
  parent.append(surface);
  const { m, pages } = doc;
  const gpu = [2, 4, 5, 7].includes(m)
    ? createCard(surface, () => {}, m, art, doc.carved, 864)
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
    function draw(t) {
      const progress = Math.min(1, Math.max(0, (t - 2.5) / 1.45));
      const turn = Math.PI * (0.5 - 0.5 * Math.cos(progress * Math.PI));
      const next = turn >= Math.PI / 2 ? 1 : 0;
      if (side !== next) {
        side = next;
        gpu?.game(null);
        render(art, doc, side, 0, 1, 0, null, gpu);
        for (const layer of pages[side].filter(isGame)) {
          const game = gameArtwork(layer, m, doc.palette[m], gpu);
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
      gpu?.hoverLight(0.25 * Math.sin(t * 1.2), 0.12 * Math.cos(t));
      gpu?.rotate(angle, {
        drift: 0,
        rise: 0,
        height: 0,
        twist: 0,
        pitch: 0.055 * Math.sin(turn),
        roll: -0.045 * Math.sin(turn),
      });
      ctx.fillStyle = "#f4f3f0";
      ctx.fillRect(0, 0, 864, 1080);
      ctx.save();
      ctx.translate(432, 540);
      ctx.shadowColor = "#30201432";
      ctx.shadowOffsetY = 8;
      ctx.shadowBlur = 20;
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
      ctx.drawImage(gpu ? surface : art, -368, -460, 736, 920);
      ctx.restore();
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
      function tick(now) {
        try {
          const t = (now - start) / 1000;
          draw(t);
          if (t < 8) frame = requestAnimationFrame(tick);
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
export function Keepsake({ doc, expires, ready }) {
  const [busy, setBusy] = useState(false);
  const [failed, fail] = useState(false);
  const [video, setVideo] = useState(null);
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
        const blob = await record(doc);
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
    <div className="keepsake">
      <small aria-live="polite">
        {failed
          ? "Couldn’t record the card. Try again."
          : expires
            ? "Link expires " +
              new Date(expires).toLocaleDateString(undefined, {
                dateStyle: "medium",
              })
            : "Link expires after one year"}
      </small>
      {window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? (
        <Button
          disabled={!ready || busy}
          onClick={download}
          icon={<Download />}
        >
          {busy ? "Creating video…" : "Download video"}
        </Button>
      ) : (
        <small>Video export is unavailable in this browser.</small>
      )}
    </div>
  );
}
