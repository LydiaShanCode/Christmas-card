// The recipient's next step, shown as quiet text beneath the card.
// null means the opening is complete and the menu can appear.
export function openingHint({ flipped, gift, locked, won, giftSeen, gameHere }) {
  if (!flipped) return "Flip to see the back";
  if (!gift || giftSeen) return null;
  if (locked) return gameHere ? "Play the game to unlock your gift" : "Flip back to play for your gift";
  // A win opens the gift by itself, so there is nothing to ask for.
  return won ? "" : "Click on your gift to open it";
}
