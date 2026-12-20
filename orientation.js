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

// Keep pointer lighting off the artwork paint path. Only the pose and light
// uniform change, even for a card containing a high-resolution photo.
export function useHoverTilt(canvas, renderer, turning, enabled) {
  useEffect(() => {
    if (!enabled) return;
    const surface = canvas.current;
    const card = surface.parentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let yaw = 0,
      pitch = 0,
      targetX = 0,
      targetY = 0,
      frame,
      last;
    function step(now) {
      const blend = 1 - Math.exp(-(last ? now - last : 16) / 75);
      last = now;
      yaw += (targetX - yaw) * blend;
      pitch += (targetY - pitch) * blend;
      if (turning.current || reduced.matches) return reset();
      if (Math.hypot(targetX - yaw, targetY - pitch) < 0.035) {
        yaw = targetX;
        pitch = targetY;
        frame = last = undefined;
        if (!yaw && !pitch) return reset();
      } else frame = requestAnimationFrame(step);
      card.style.setProperty("--hover-yaw", yaw + "deg");
      card.style.setProperty("--hover-pitch", pitch + "deg");
      renderer?.hoverLight(...lighting(0, [yaw, pitch], flat));
    }
    function aim(x, y) {
      targetX = x;
      targetY = y;
      frame ??= requestAnimationFrame(step);
    }
    function move(event) {
      if (
        event.pointerType !== "mouse" ||
        event.buttons ||
        turning.current ||
        reduced.matches
      )
        return;
      const rect = surface.getBoundingClientRect();
      const axis = (value) => Math.max(-1, Math.min(1, 2 * value - 1));
      aim(
        9 * axis((event.clientX - rect.left) / rect.width),
        -7 * axis((event.clientY - rect.top) / rect.height),
      );
    }
    function leave() {
      if (frame || yaw || pitch) aim(0, 0);
    }
    function reset() {
      cancelAnimationFrame(frame);
      frame = last = undefined;
      if (!yaw && !pitch && !card.style.getPropertyValue("--hover-yaw")) return;
      yaw = pitch = targetX = targetY = 0;
      card.style.removeProperty("--hover-yaw");
      card.style.removeProperty("--hover-pitch");
      renderer?.hoverLight(0, 0);
    }
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerleave", leave);
    surface.addEventListener("pointerdown", reset);
    surface.addEventListener("keydown", reset);
    window.addEventListener("blur", reset);
    reduced.addEventListener("change", reset);
    return () => {
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerleave", leave);
      surface.removeEventListener("pointerdown", reset);
      surface.removeEventListener("keydown", reset);
      window.removeEventListener("blur", reset);
      reduced.removeEventListener("change", reset);
      reset();
    };
  }, [canvas, renderer, turning, enabled]);
}
