// Browser-only, opt in once per POS session. Never send a job twice on failure.
let client;
let queues = [];
const key = "stt.qz.settings.v1";

function paper(html) {
  // Strip active content and external resources before passing markup to QZ.
  const template = document.createElement("template");
  template.innerHTML = html;
  for (const el of template.content.querySelectorAll("*")) {
    if (!/^(STYLE|DIV|SPAN|P|BR|HR|B|STRONG|I|EM|SMALL|H[1-6]|TABLE|THEAD|TBODY|TFOOT|TR|TH|TD|IMG|PRE|SECTION|HEADER|FOOTER|UL|OL|LI)$/.test(el.tagName)) {
      el.remove();
      continue;
    }
    for (const attr of [...el.attributes]) {
      if (attr.name === "src" && el.tagName === "IMG" && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(attr.value)) continue;
      if (!/^(class|style|colspan|rowspan|width|height|id)$/.test(attr.name)) el.removeAttribute(attr.name);
    }
    if (el.tagName === "STYLE" && /url\s*\(|@import|\\/i.test(el.textContent)) el.remove();
    if (/url\s*\(|@import|\\/i.test(el.getAttribute("style") || "")) el.removeAttribute("style");
  }
  return "<html><body>" + template.innerHTML + "</body></html>";
}

async function send({ printerName, html }) {
  if (!client?.websocket.isActive()) return { ok: false, error: "Reconnect QZ Tray in Printer Settings" };
  if (!queues.includes(printerName) || !html) return { ok: false, error: "Check printer and print content" };
  try {
    await client.print(client.configs.create(printerName), [
      { type: "pixel", format: "html", flavor: "plain", data: paper(html) }
    ]);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

export const qzBridge = {
  printReceipt: send, printKitchen: send, printStickers: send, testPrint: send,
  async savePrintSettings(settings) {
    const previous = JSON.parse(localStorage.getItem(key) || "{}");
    if (queues.length === 1 && previous?.stickerPrinter && !queues.includes(previous.stickerPrinter) && !settings.stickerPrinter) {
      settings = { ...settings, stickerPrinter: previous.stickerPrinter, autoPrintStickers: false };
    }
    localStorage.setItem(key, JSON.stringify(settings));
  }
};

const target = "BIXOLON SRP-E300";
export function shouldStartQz() {
  if (window.electronPOS) return false;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch { saved = {}; }
  if (saved?.receiptKitchenPrinter) return saved.receiptKitchenPrinter === target;
  return /Windows/i.test(navigator.userAgent) && window.matchMedia("(display-mode: standalone)").matches;
}

export async function connectQz(direct = false, progress = () => {}, startup = false) {
  progress("Loading the printer software…");
  const mod = await import("qz-tray");
  const qz = mod.default ?? mod;
  progress("Connecting to QZ Tray. Check for a permission window from app.spillthetea.vip.");
  if (!qz.websocket.isActive()) await qz.websocket.connect(startup ? { retries: 2, delay: 3 } : { retries: 0 });
  progress("Connected to QZ Tray. Allow the printer search when prompted.");
  const result = direct ? await qz.printers.find(target) : await qz.printers.find();
  const names = (Array.isArray(result) ? result : [result]).filter(name => typeof name === "string" && name);
  if ((direct || startup) && !names.includes(target)) throw new Error("Exact BIXOLON SRP-E300 queue missing. Try Connect QZ Tray to list all printers.");
  if (!names.length) throw new Error("QZ Tray returned an empty list. Try Find BIXOLON SRP-E300.");
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch { saved = {}; }
  const restored = names.includes(saved?.receiptKitchenPrinter) && (!startup || saved.receiptKitchenPrinter === target);
  const receipt = restored ? saved.receiptKitchenPrinter : names.includes(target) ? target : "";
  const sticker = names.includes(saved?.stickerPrinter) ? saved.stickerPrinter : "";
  queues = names;
  client = qz;
  return {
    printers: names.map(name => ({ name })), receipt, sticker,
    tickets: restored && saved.autoPrintKitchen === true,
    receipts: restored && saved.autoPrintReceipt === true,
    labels: !!sticker && saved.autoPrintStickers === true
  };
}
