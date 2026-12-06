export interface HelpTipContent {
  title: string;
  body: string;
  hotkey?: string;
}

/** A shown tip always disappears on its own after 4 s — even if the
    cursor never moves (desktop) or the finger stays down (touch). */
const AUTO_HIDE_MS = 4000;

let currentTimer: number | null = null;
let hideTimer: number | null = null;
let currentTip: HTMLElement | null = null;

export function scheduleHelpTip(
  anchor: HTMLElement,
  content: HelpTipContent,
  delayMs = 1500
) {
  cancelHelpTip();
  if (delayMs <= 0) {
    showTip(anchor, content);
    return;
  }
  currentTimer = window.setTimeout(() => {
    currentTimer = null;
    showTip(anchor, content);
  }, delayMs);
}

export function cancelHelpTip() {
  if (currentTimer !== null) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  hideTip();
}

export function hideTip() {
  if (hideTimer !== null) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  if (currentTip && currentTip.parentNode) currentTip.parentNode.removeChild(currentTip);
  currentTip = null;
}

function showTip(anchor: HTMLElement, content: HelpTipContent) {
  hideTip();

  const rect = anchor.getBoundingClientRect();
  const tip = document.createElement("div");
  tip.className = "help-tip";
  tip.setAttribute("role", "tooltip");
  tip.innerHTML = `
    <div class="help-tip__title">${escape(content.title)}</div>
    <div class="help-tip__body">${escape(content.body)}</div>
    ${content.hotkey ? `<div class="help-tip__hotkey">${escape(content.hotkey)}</div>` : ""}
  `;
  document.body.appendChild(tip);

  const tipRect = tip.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  let left = centerX - tipRect.width / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8));
  let top = rect.top - tipRect.height - 8;
  if (top < 8) top = rect.bottom + 8;

  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
  currentTip = tip;

  hideTimer = window.setTimeout(() => {
    hideTimer = null;
    hideTip();
  }, AUTO_HIDE_MS);
}

function escape(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}