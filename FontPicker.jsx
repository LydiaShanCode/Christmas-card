import { variants } from "./variants";
import React, { useState } from "react";
import { Button, Input, Menu, MenuLabel, MenuItem, Pressable } from "./base";
import { ChevronDown, Search } from "lucide-react";
import { fonts, fontFamily } from "./render";

// Only keep the permitted list in memory. Cards store one family name per layer.
let deviceFonts = [],
  deviceFaces = [];
function Choices({ value, onChange }) {
  const [families, setFamilies] = useState(deviceFonts);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function discover() {
    setBusy(true);
    try {
      const faces = await window.queryLocalFonts();
      deviceFaces = faces;
      deviceFonts = [
        ...new Set(faces.map((f) => f.family).filter(Boolean)),
      ].sort((a, b) => a.localeCompare(b));
      setFamilies(deviceFonts);
      setNotice(
        deviceFonts.length ? "" : "No fonts returned. Try a family name.",
      );
    } catch {
      setNotice("Device fonts unavailable. Type a family name instead.");
    } finally {
      setBusy(false);
    }
  }
  const term = query.trim();
  const matches = (name) => name.toLowerCase().includes(term.toLowerCase());
  const defaults = Object.keys(fonts).filter(
    (k) => matches(k) || matches(fonts[k]),
  );
  const names = [
    ...new Set([
      ...(value.startsWith("local:") ? [value.slice(6)] : []),
      ...families,
    ]),
  ].filter(matches);
  function row(key, label) {
    const selected = key === value;
    return (
      <MenuItem
        key={key}
        tabIndex={-1}
        role="menuitemradio"
        aria-label={label}
        aria-checked={selected}
        checked={selected}
        active={selected}
        onSelect={() => onChange(key)}
      >
        <span style={{ fontFamily: fontFamily(key), fontSize: 18 }}>
          {label}
        </span>
      </MenuItem>
    );
  }
  return (
    <>
      <div className="font-search">
        <Input
          icon={<Search />}
          aria-label="Search fonts"
          placeholder="Search or type a family"
          maxLength={128}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (["Home", "End", " "].includes(e.key)) e.stopPropagation();
          }}
        />
        {typeof window.queryLocalFonts === "function" && !families.length && (
          <Button variant="ghost" disabled={busy} onClick={discover}>
            {busy ? "Reading fonts…" : "Show device fonts"}
          </Button>
        )}
        {notice && <small role="status">{notice}</small>}
      </div>
      {term &&
        !names.some((n) => n.toLowerCase() === term.toLowerCase()) &&
        !defaults.some((k) => fonts[k].toLowerCase() === term.toLowerCase()) &&
        !families.length && (
          <>
            <MenuItem tabIndex={-1} onSelect={() => onChange("local:" + term)}>
              Use “{term}”
            </MenuItem>
            <small>Unavailable fonts fall back to Inter.</small>
          </>
        )}
      {defaults.length > 0 && <MenuLabel>Imprint</MenuLabel>}
      {defaults.map((k) => row(k, k))}
      {names.length > 0 && <MenuLabel>On this device</MenuLabel>}
      {names.map((n) => row("local:" + n, n))}
      {!names.length && !defaults.length && families.length > 0 && (
        <small>No matching fonts</small>
      )}
    </>
  );
}
export function FontPicker({ value, onChange }) {
  const label = value.startsWith("local:") ? value.slice(6) : value;
  return (
    <Menu
      className="b-dropdown font-picker"
      width="min(252px, calc(100vw - 64px))"
      label="Font"
      trigger={
        <Pressable
          className="b-input b-dropdown__trigger"
          aria-label={"Font: " + label}
        >
          <span>{label}</span>
          <ChevronDown />
        </Pressable>
      }
    >
      <Choices value={value} onChange={onChange} />
    </Menu>
  );
}

export function VariantPicker({ font, value, onChange }) {
  const options = variants(font, deviceFaces);
  if (options.length < 2 && !value?.face) return null;
  const label =
    value?.label ??
    (font === "Exposure VAR"
      ? "0"
      : options.find((v) => v.label === "Regular")?.label || "Default");
  return (
    <Menu
      className="b-dropdown variant-picker"
      width="min(216px, calc(100vw - 40px))"
      label="Font variant"
      trigger={
        <Pressable
          className="b-input b-dropdown__trigger"
          aria-label={"Font variant: " + label}
        >
          <span>{label}</span>
          <ChevronDown />
        </Pressable>
      }
    >
      {options.map((v) => (
        <MenuItem
          key={v.face || v.label}
          tabIndex={-1}
          role="menuitemradio"
          checked={label === v.label}
          aria-checked={label === v.label}
          onSelect={() => onChange(v)}
        >
          <span
            style={{
              fontFamily: fontFamily(font, v),
              fontWeight: v.weight || 400,
              fontStyle: v.italic ? "italic" : "normal",
              fontSize: 16,
            }}
          >
            {v.label}
          </span>
        </MenuItem>
      ))}
    </Menu>
  );
}
