const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");

const isDev = !app.isPackaged;
let mainWindow = null;

const ONLINE_POS_URL = (isDev && process.env.STT_POS_URL) || "https://app.spillthetea.vip";
const LOAD_LOCAL_IN_DEV = process.env.STT_POS_LOAD_LOCAL === "1";

function getSettingsPath() {
  return path.join(app.getPath("userData"), "spill-the-tea-print-settings.json");
}

function loadPrintSettings() {
  try {
    const file = fs.readFileSync(getSettingsPath(), "utf8");
    return JSON.parse(file);
  } catch {
    return {
      receiptKitchenPrinter: "",
      stickerPrinter: "",
      autoPrintReceipt: true,
      autoPrintKitchen: true,
      autoPrintStickers: true,
    };
  }
}

function savePrintSettings(settings) {
  fs.writeFileSync(getSettingsPath(), JSON.stringify(settings, null, 2), "utf8");
  return settings;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 980,
    minWidth: 1200,
    minHeight: 800,
    backgroundColor: "#fff7f9",
    autoHideMenuBar: true,
    title: "Spill The Tea POS",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      devTools: isDev,
    },
  });

  const origin = new URL(isDev && LOAD_LOCAL_IN_DEV ? "http://localhost:3000" : ONLINE_POS_URL).origin;
  function external(url) {
    if (/^(https:|whatsapp:|mailto:)/i.test(url)) {
      shell.openExternal(url).catch(console.error);
    }
  }
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url === "about:blank" || new URL(url).origin === origin) {
      return { action: "allow" };
    }
    external(url);
    return { action: "deny" };
  });
  for (const eventName of ["will-navigate", "will-redirect"]) {
    mainWindow.webContents.on(eventName, (event, url) => {
      if (new URL(url).origin !== origin) {
        event.preventDefault();
        if (eventName === "will-navigate") external(url);
      }
    });
  }

  if (isDev && LOAD_LOCAL_IN_DEV) {
    mainWindow.loadURL("http://localhost:3000");
  } else {
    mainWindow.loadURL(ONLINE_POS_URL);
  }
}

app.whenReady().then(() => {
  createMainWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

function handlePos(channel, handler) {
  ipcMain.handle(channel, (event, ...args) => {
    const origin = new URL(isDev && LOAD_LOCAL_IN_DEV ? "http://localhost:3000" : ONLINE_POS_URL).origin;
    if (!mainWindow || event.sender !== mainWindow.webContents ||
        event.senderFrame !== mainWindow.webContents.mainFrame ||
        new URL(event.senderFrame.url).origin !== origin) throw Error("Unauthorized POS request");
    return handler(event, ...args);
  });
}

handlePos("electron-pos:ping", async () => {
  return {
    ok: true,
    appName: app.getName(),
    appVersion: app.getVersion(),
    isPackaged: app.isPackaged,
    url: mainWindow ? mainWindow.webContents.getURL() : null,
  };
});

handlePos("printers:list", async () => {
  if (!mainWindow) return [];
  try {
    return (await mainWindow.webContents.getPrintersAsync()) || [];
  } catch (error) {
    console.error("Could not list printers", error);
    return [];
  }
});

handlePos("print-settings:load", async () => loadPrintSettings());

handlePos("print-settings:save", async (_event, settings) => savePrintSettings(settings));

handlePos("print:test", async (_event, { printerName, html, printOptions }) => {
  return await printHtmlToPrinter({
    printerName,
    html: html || "<html><body style='font-family:Arial;padding:12px'>Test Print - Spill The Tea</body></html>",
    printOptions,
  });
});

handlePos("print:receipt", async (_event, { printerName, html, printOptions }) => {
  return await printHtmlToPrinter({ printerName, html, printOptions });
});

handlePos("print:kitchen", async (_event, { printerName, html, printOptions }) => {
  return await printHtmlToPrinter({ printerName, html, printOptions });
});

handlePos("print:stickers", async (_event, { printerName, html, printOptions }) => {
  return await printHtmlToPrinter({ printerName, html, printOptions });
});

async function printHtmlToPrinter({ printerName, html, printOptions = {} }) {
  return new Promise((resolve) => {
    const printWindow = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: true, javascript: false },
    });

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
      if (!printWindow.isDestroyed()) printWindow.close();
    };

    const timeout = setTimeout(() => {
      finish({ ok: false, error: "Print timed out" });
    }, 15000);

    printWindow.webContents.once("did-finish-load", async () => {
      const options = {
        silent: true,
        printBackground: true,
        deviceName: printerName || "",
        margins: { marginType: "none" },
        ...printOptions,
      };

      printWindow.webContents.print(options, (success, failureReason) => {
        clearTimeout(timeout);
        if (!success) finish({ ok: false, error: failureReason || "Print failed" });
        else finish({ ok: true });
      });
    });

    printWindow.webContents.once("did-fail-load", (_event, errorCode, errorDescription) => {
      clearTimeout(timeout);
      finish({ ok: false, error: errorDescription || `Failed to load print content (${errorCode})` });
    });

    printWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
  });
}
