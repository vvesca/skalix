import { scheduleHelpTip, cancelHelpTip } from "$lib/help-tip";

export function helpTip(node: HTMLElement, opts: { title: string; body: string; hotkey?: string; delay?: number }) {
  const delay = opts.delay ?? 1500;

  const enter = () => scheduleHelpTip(node, opts, delay);
  const leave = () => cancelHelpTip();
  const focus = () => scheduleHelpTip(node, opts, delay);
  const blur = () => cancelHelpTip();

  node.addEventListener("mouseenter", enter);
  node.addEventListener("mouseleave", leave);
  node.addEventListener("focus", focus);
  node.addEventListener("blur", blur);

  return {
    update(newOpts: typeof opts) {
      opts = newOpts;
    },
    destroy() {
      node.removeEventListener("mouseenter", enter);
      node.removeEventListener("mouseleave", leave);
      node.removeEventListener("focus", focus);
      node.removeEventListener("blur", blur);
      cancelHelpTip();
    }
  };
}