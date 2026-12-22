import React, { useEffect, useRef, useState } from "react";
import {
  Plus,
  X,
  Copy,
  Trash2,
  Pencil,
  Link2,
  Layers,
  Check,
} from "lucide-react";
import { Button, Card, IconButton, Input, Pressable } from "./base";
import { designOnly, listDrafts, newDraft, saveDraft } from "./drafts";
import "./cards.css";

export function MyCards({ current, template, open, close, rename }) {
  const dialog = useRef(null);
  const [cards, setCards] = useState([]);
  const [action, setAction] = useState(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState("");
  const active = current.current;
  useEffect(() => {
    dialog.current.showModal();
    saveDraft(active)
      .then(listDrafts)
      .then(setCards)
      .catch(() =>
        setError(
          "Couldn’t save your draft. Copy the link before leaving this page.",
        ),
      );
  }, []);

  function edit(type, card) {
    setAction({ type, card });
    setName(type === "Rename" ? card.name : "");
    setManual("");
    setError("");
  }
  async function submit(event, selected) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const { type, card } = action || {};
      if (type === "Delete") {
        const next =
          card.id === active.id
            ? (cards.find((c) => c.id !== card.id) ?? newDraft(template))
            : active;
        await saveDraft(next, true, card.id);
        if (next.id !== active.id) return open(next);
        setCards(cards.filter((c) => c.id !== card.id));
      } else if (type === "Rename") {
        const changed = { ...card, name: name.trim() };
        await saveDraft(changed);
        if (card.id === active.id) rename(changed.name);
        setCards(cards.map((c) => (c.id === card.id ? changed : c)));
      } else {
        const next =
          selected ??
          newDraft(
            card ? designOnly(card.doc) : template,
            name.trim() || undefined,
          );
        if (next.id === active.id) return close();
        await saveDraft(next, true);
        return open(next);
      }
      setAction(null);
    } catch {
      setError(
        "Couldn’t save your changes. Check the storage available in this browser.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function copy(card) {
    setManual("");
    try {
      await navigator.clipboard.writeText(card.url);
      setCopied(card.id);
    } catch {
      setManual(card.url);
    }
  }
  return (
    <dialog
      className="library"
      ref={dialog}
      aria-labelledby="library-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) action ? setAction(null) : close();
      }}
    >
      <Card padding="lg" elevation="medium">
        <div className="library-heading">
          <h2 id="library-title">
            {action ? action.type + " card" : "My cards"}
          </h2>
          <IconButton label="Close" disabled={busy} onClick={close}>
            <X />
          </IconButton>
        </div>
        {action ? (
          <form className="draft-form" onSubmit={(e) => submit(e)}>
            {action.type === "Delete" ? (
              <p>
                Delete “{action.card.name}” from this browser? Links you’ve
                already sent will still work.
              </p>
            ) : (
              <>
                {action.card && action.type !== "Rename" && (
                  <p>
                    Reuse the decorations and games from “{action.card.name}”.
                    Messages, photos, handwriting and gifts stay with the
                    original.
                  </p>
                )}
                <label>
                  Card name · only you see this
                  <Input
                    autoFocus
                    maxLength={48}
                    placeholder="For Hanna"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
              </>
            )}
            <div className="row">
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => setAction(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busy || (action.type === "Rename" && !name.trim())}
                variant={action.type === "Delete" ? "danger" : "secondary"}
              >
                {action.type === "New" ? "Create card" : action.type}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p>
              Drafts autosave in this browser only. Keep shared links somewhere
              safe, especially cards with gifts. Gift links aren’t saved here.
            </p>
            <Button
              icon={<Plus />}
              disabled={busy || !cards.length}
              onClick={() => edit("New")}
            >
              New card
            </Button>
            {manual && (
              <Input
                readOnly
                autoFocus
                aria-label="Copy this link"
                value={manual}
                onFocus={(e) => e.target.select()}
              />
            )}
            <div className="drafts">
              {cards.map((card) => (
                <div className="draft" key={card.id}>
                  <Pressable
                    className="draft-open"
                    disabled={busy}
                    onClick={(e) => submit(e, card)}
                  >
                    <span className="draft-stack">
                      {card.cover ? (
                        <img src={card.cover} alt="" />
                      ) : (
                        <Layers />
                      )}
                    </span>
                    <span className="draft-info">
                      <strong>{card.name}</strong>
                      <small>
                        {card.id === active.id ? "Editing" : "Draft"} ·{" "}
                        {new Date(card.updated).toLocaleDateString()}
                      </small>
                      {card.needsGift && !card.doc.gift && (
                        <small>Reattach gift before sharing</small>
                      )}
                      {card.url && (
                        <small>
                          {card.expires <= Date.now() ? "Link expired" : card.edited
                            ? "Edited since last link"
                            : "Link created"}
                        </small>
                      )}
                    </span>
                  </Pressable>
                  <div className="row">
                    <IconButton
                      label={"Rename " + card.name}
                      title="Rename"
                      onClick={() => edit("Rename", card)}
                    >
                      <Pencil />
                    </IconButton>
                    <IconButton
                      label={"Duplicate design of " + card.name}
                      title="Duplicate design"
                      onClick={() => edit("Duplicate", card)}
                    >
                      <Copy />
                    </IconButton>
                    <IconButton
                      label={"Delete " + card.name}
                      title="Delete"
                      onClick={() => edit("Delete", card)}
                    >
                      <Trash2 />
                    </IconButton>
                    {card.url && (!card.expires || card.expires > Date.now()) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={copied === card.id ? <Check /> : <Link2 />}
                        onClick={() => copy(card)}
                      >
                        {copied === card.id ? "Copied" : "Copy last link"}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </Card>
    </dialog>
  );
}

export function CardStack({ current, thumbnail, manage, open, create }) {
  const root = useRef(null);
  const trigger = useRef(null);
  const [expanded, expand] = useState(false);
  const [others, setOthers] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = current.current;
  useEffect(() => {
    listDrafts()
      .then((cards) => setOthers(cards.filter((c) => c.id !== active.id)))
      .catch(() => setError("Couldn’t load cards."));
  }, [active.id]);
  useEffect(() => {
    if (!expanded) return;
    function dismiss(e) {
      if (!root.current?.contains(e.target)) expand(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [expanded]);
  const cards = [{ ...active, cover: thumbnail }, ...others].sort(
    (a, b) => (b.created ?? b.updated) - (a.created ?? a.updated),
  );
  async function select(card) {
    if (card.id === active.id) {
      expand(false);
      return;
    }
    setBusy(true);
    try {
      await saveDraft({ ...current.current, cover: thumbnail });
      await saveDraft(card, true);
      open(card);
    } catch {
      setError("Couldn’t save this card. Check your browser storage.");
      setBusy(false);
    }
  }
  return (
    <div
      ref={root}
      className="card-corner"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !e.buttons) expand(true);
      }}
      onPointerLeave={(e) => {
        if (
          e.pointerType === "mouse" &&
          !root.current.contains(document.activeElement)
        )
          expand(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          expand(false);
          trigger.current.focus();
        }
      }}
    >
      <Pressable
        ref={trigger}
        aria-label="My cards"
        aria-expanded={expanded}
        className="pile"
        onClick={() => expand(true)}
      >
        {cards.length === 1 && <span className="ghost-card" />}
        {cards
          .slice(0, 4)
          .reverse()
          .map((card, i, items) => (
            <span key={card.id} style={{ "--depth": items.length - 1 - i }}>
              {card.cover && <img src={card.cover} alt="" />}
            </span>
          ))}
      </Pressable>
      {expanded && (
        <div className="pile-popover">
          <Card elevation="medium" className="pile-sheet">
            <div className="pile-grid">
              {cards.map((card) => (
                <Pressable
                  disabled={busy}
                  key={card.id}
                  aria-current={active.id === card.id ? "true" : undefined}
                  onClick={() => select(card)}
                >
                  <span>{card.cover && <img src={card.cover} alt="" />}</span>
                  <small>{card.name}</small>
                </Pressable>
              ))}
              <Pressable disabled={busy} onClick={create}>
                <span className="ghost-card">
                  <Plus />
                </span>
                <small>New card</small>
              </Pressable>
            </div>
            {error && <small role="alert">{error}</small>}
            <Button variant="ghost" onClick={manage}>
              Manage cards
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
