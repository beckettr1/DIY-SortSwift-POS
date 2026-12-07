/**
 * Brass & Board Show POS: Google Sheet backup
 *
 * Setup (about 5 minutes):
 * 1. Make a new Google Sheet (name it e.g. "Show POS Backup").
 * 2. Extensions > Apps Script. Delete what's there, paste this whole file.
 * 3. Change TOKEN below to a password of your own. Never commit the real one to GitHub.
 * 4. Click Deploy > New deployment > type "Web app".
 *      Execute as: Me
 *      Who has access: Anyone
 *    Click Deploy, approve the Google permission prompt, copy the Web app URL (ends in /exec).
 * 5. In the POS: Settings > Google Sheet backup > paste the URL and the same password > Send test row.
 *
 * If you edit this script later: Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy.
 * Otherwise the old code keeps running.
 */

const TOKEN = "CHANGE-ME";   // must match "Backup password" in the POS
const SHEET_NAME = "Sales";
const HEADERS = ["Order ID", "Date", "Time", "Payment", "Customer", "Item", "Details", "Type", "Qty",
                 "List price", "Unit paid", "Line paid", "Sale total", "Sale discount", "SKU", "Bin", "Sandbox", "Logged at"];

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.token !== TOKEN) return reply({ ok: false, error: "Wrong backup password" });
    if (body.test) return reply({ ok: true, test: true });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const sh = getSheet();
      const sale = body.sale;
      const last = sh.getLastRow();
      if (last > 1) {
        const ids = sh.getRange(2, 1, last - 1, 1).getValues().flat();
        if (ids.indexOf(sale.id) !== -1) return reply({ ok: true, duplicate: true }); // already backed up
      }
      const d = new Date(sale.at);
      const tz = Session.getScriptTimeZone();
      const discount = round2((sale.dealDisc || 0) + (sale.extra || 0));
      const rows = sale.lines.map(l => [
        sale.id,
        Utilities.formatDate(d, tz, "yyyy-MM-dd"),
        Utilities.formatDate(d, tz, "h:mm a"),
        sale.method, sale.customer, l.name, l.meta, l.type, l.qty,
        l.listPrice, l.unitPaid, l.linePaid, sale.total, discount,
        String(l.skuId || ""), l.bin, sale.sandbox ? "yes" : "", new Date()
      ]);
      if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
      return reply({ ok: true, rows: rows.length });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sh;
}

function round2(n) { return Math.round(n * 100) / 100; }
function reply(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
