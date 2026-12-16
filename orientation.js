import { useEffect, useRef, useState } from "react";

const rad = Math.PI / 180;
const flat = [0, 0];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// DeviceOrientation uses intrinsic Z, X, Y rotations. Projecting the display
// normal onto the starting screen axes avoids jumps across the Euler seams.
function basis({ alpha, beta, gamma }) {
  const a = (alpha ?? 0) * rad,
    b = beta * rad,
    g = gamma * rad;
  const ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b),
    cg = Math.cos(g),
    sg = Math.sin(g);
  return {
    right: [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg],
    up: [-sa * cb, ca * cb, sb],
    normal: [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg],
  };
}

export function useDeviceTilt(paused) {
  const [status, setStatus] = useState("off");
  const [offset, setOffset] = useState(flat);
  const enabled = status === "on";
  const frozen = useRef(paused);
  useEffect(() => {
    frozen.current = paused;
  }, [paused]);
  const supported = Boolean(
    window.DeviceOrientationEvent && navigator.maxTouchPoints,
  );
  async function toggle() {
    if (enabled) {
      setStatus("off");
      setOffset(flat);
      return;
    }
    const sensor = window.DeviceOrientationEvent;
    if (!sensor || !window.isSecureContext) {
      setStatus("unavailable");
      return;
    }
    setStatus("pending");
    try {
      const access = sensor.requestPermission
        ? await sensor.requestPermission()
        : "granted";
      setStatus(access === "granted" ? "on" : "denied");
    } catch {
      setStatus("denied");
    }
  }
  useEffect(() => {
    if (!enabled) return;
    let origin,
      angle,
      previous = flat,
      last = 0;
    const timeout = window.setTimeout(() => {
      setStatus("unavailable");
      setOffset(flat);
    }, 3500);
    function sample(event) {
      if (
        document.hidden ||
        !Number.isFinite(event.beta) ||
        !Number.isFinite(event.gamma)
      )
        return;
      const next = screen.orientation?.angle ?? window.orientation ?? 0;
      if (frozen.current && origin) return;
      const { normal } = basis(event);
      if (!origin || angle !== next) {
        clearTimeout(timeout);
        origin = basis(event);
        angle = next;
        last = 0;
        previous = flat;
        setOffset(flat);
        return;
      }
      const now = performance.now();
      if (last && now - last < 32) return;
      const x = dot(normal, origin.right),
        y = dot(normal, origin.up);
      const c = Math.cos(angle * rad),
        s = Math.sin(angle * rad);
      const target = [x * c - y * s, x * s + y * c];
      const blend = last ? 1 - Math.exp(-(now - last) / 75) : 1;
      last = now;
      const filtered = target.map(
        (v, i) => previous[i] + (v - previous[i]) * blend,
      );
      // Hold the last sample below a quarter degree of movement.
      if (
        Math.hypot(filtered[0] - previous[0], filtered[1] - previous[1]) < 0.004
      )
        return;
      previous = filtered;
      setOffset(filtered);
    }
    window.addEventListener("deviceorientation", sample);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("deviceorientation", sample);
    };
  }, [enabled]);
  const message =
    status === "denied"
      ? "Motion access denied. Drag the card in Preview to tilt it."
      : status === "unavailable"
        ? "No motion data. Drag the card in Preview to tilt it."
        : "";
  return {
    supported,
    enabled,
    pending: status === "pending",
    message,
    toggle,
    offset: enabled ? offset : flat,
  };
}

// Compose the card's Y then X rotations with the measured screen tilt.
// The studio stays fixed, including while a cover is swinging open.
export function lighting(light, tilt, device, coverAngle = 0) {
  const yaw = (tilt[0] + coverAngle) * rad,
    pitch = tilt[1] * rad;
  const side = Math.sin(yaw),
    up = Math.sin(pitch) * Math.cos(yaw);
  const facing = Math.cos(yaw) * Math.cos(pitch);
  const x =
    side * Math.sqrt(Math.max(0, 1 - device[0] ** 2)) + device[0] * facing;
  const y =
    up * Math.sqrt(Math.max(0, 1 - device[1] ** 2)) + device[1] * facing;
  return [light + 1.5 * x, 2.5 * y];
}
