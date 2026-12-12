const bindings = [
  ["W A S D", "Move"],
  ["Shift", "Sprint"],
  ["Space", "Jump"],
  ["Mouse", "Look around"],
  ["Left click / J", "Fire"],
  ["Right click", "Aim"],
  ["1–7 / Wheel", "Switch weapon"],
  ["R", "Reload"],
  ["V", "Switch camera"],
  ["− / +", "Zoom out / in"],
  ["Shift + Wheel", "Adjust camera distance"],
  ["Hold C", "Face Ray in third person"],
  ["E", "Use console"],
  ["Q", "Throw echo lure"],
  ["F", "Toggle torch"],
  ["M", "Expand tracker"],
  ["Esc / P", "Pause"],
  ["H / ?", "Show shortcuts"],
];
export function shortcutList() {
  const list = document.createElement("dl");
  list.className = "shortcuts";
  for (const [keys, description] of bindings) {
    const pair = document.createElement("div");
    pair.innerHTML =
      "<dt>" + description + "</dt><dd><kbd>" + keys + "</kbd></dd>";
    list.append(pair);
  }
  return list;
}
