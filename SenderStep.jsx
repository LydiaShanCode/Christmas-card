import React, { useState } from "react";
import { Button, Input } from "./base";

const remembered = "imprint-sender";
function lastName() {
  try {
    return localStorage.getItem(remembered) || "";
  } catch {
    return "";
  }
}

// Ask who the card is from just before the wax is stamped with their initials.
export function SenderStep({ name, seal }) {
  const [value, setValue] = useState(() => name ?? lastName());
  return (
    <form
      className="sender-step"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          localStorage.setItem(remembered, value.trim());
        } catch {
          // Storage may be blocked in a private browser.
        }
        // Close the phone keyboard so the stamp is visible.
        document.activeElement?.blur();
        seal(value);
      }}
    >
      <label>
        <span>From:</span>
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Your name"
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={40}
          autoFocus={matchMedia("(pointer: fine)").matches}
        />
      </label>
      <Button type="submit" variant="secondary">Seal envelope</Button>
    </form>
  );
}
