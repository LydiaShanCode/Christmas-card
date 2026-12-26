import React, { useEffect, useState } from "react";
import { Button, Input } from "./base";
import { cleanName } from "./sender";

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
  const named = !!cleanName(value);
  const [finished, setFinished] = useState(named);
  // Offer the seal once typing pauses, then keep it while there is a name.
  useEffect(() => {
    if (!named) return setFinished(false);
    const pause = setTimeout(() => setFinished(true), 700);
    return () => clearTimeout(pause);
  }, [value, named]);
  return (
    <form
      className="sender-step"
      onSubmit={(e) => {
        e.preventDefault();
        if (!named) return;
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
      {/* Phones only show their own cursor after a tap, so draw one until then. */}
      <div className="sender-name" data-empty={!value || undefined}>
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => setFinished(named)}
          placeholder="Your name"
          aria-label="Your name"
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={40}
          autoFocus={matchMedia("(pointer: fine)").matches}
        />
        {!value && <span className="sender-prompt" aria-hidden="true">Your name</span>}
      </div>
      <Button type="submit" variant="secondary" className="seal-button" data-shown={(named && finished) || undefined}>Seal envelope</Button>
    </form>
  );
}
