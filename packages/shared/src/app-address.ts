// Addresses inside the app ("/squad"), as the server writes them into notifications and links carry them.
// Screens that moved keep an entry here: a notification stays on a phone with the address it was sent with,
// and has to open what it was about.
const MOVED = new Map([
  ["challenges", "/squad?view=challenges"], // a tab of its own until 2026-12-08
]);

/** Where an address lives today. Takes a path ("/challenges") or the app's own link ("squadsix://challenges"). */
export function currentAddress(address: string): string {
  const screen = /^(?:[a-z][a-z0-9+.-]*:\/\/)?\/?([a-z-]+)\/?(?:[?#].*)?$/i.exec(address)?.[1];
  return (screen && MOVED.get(screen)) ?? address;
}
