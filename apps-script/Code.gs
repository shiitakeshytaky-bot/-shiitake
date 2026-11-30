/**
 * شيتاكي - استقبال الطلبات
 * يسجل كل طلب في شيت Orders، يحفظ صورة الإيصال في Drive، ويبعت إيميل إشعار.
 * ركّبه من: Google Sheet جديد > Extensions > Apps Script (راجعي SETUP.md)
 */
const CONFIG = {
  NOTIFY_EMAIL: 'PUT_YOUR_EMAIL_HERE',      // الإيميل اللي يجيله إشعار كل طلب
  ADMIN_KEY: 'PUT_A_LONG_SECRET_HERE',      // كلمة سر الداش بورد (اختاري جملة طويلة)
  SHEET_NAME: 'Orders',
  RECEIPTS_FOLDER: 'Shiitakee Receipts',
  DEPOSIT_RATE: 0.25,
  TZ: 'Africa/Cairo'
};

const STATUSES = ['جديد', 'تم تأكيد العربون', 'تم الشحن', 'تم التسليم', 'ملغي'];
const HEADERS = ['رقم الطلب', 'التاريخ', 'الاسم', 'التليفون', 'واتساب', 'المحافظة', 'العنوان',
                 'ملاحظات', 'المنتجات', 'الإجمالي', 'العربون', 'المتبقي', 'صورة الإيصال', 'الحالة', 'رقم البوليصة', 'بيانات المنتجات (JSON)'];
const KEYS = ['id', 'date', 'name', 'phone', 'wa', 'gov', 'address', 'note', 'items',
              'total', 'deposit', 'rest', 'receipt', 'status', 'waybill', 'itemsJson'];

/** شغّليها مرة واحدة من المحرر لمنح الصلاحيات وتجهيز الشيت */
function setup() {
  ensureSheet_();
  MailApp.getRemainingDailyQuota();
  DriveApp.getRootFolder();
}

function doGet() {
  return json_({ ok: true, service: 'shiitakee-orders' });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'order') return json_(createOrder_(d));
    if (d.action === 'track') return json_(track_(d));   // للعميلة: برقم الطلب + التليفون
    if (d.action === 'list' || d.action === 'status' || d.action === 'waybill') {
      if (!d.key || d.key !== CONFIG.ADMIN_KEY) return json_({ ok: false, error: 'unauthorized' });
      if (d.action === 'list') return json_(listOrders_());
      return json_(d.action === 'status' ? setStatus_(d) : setField_(d.id, 'waybill', clean_(d.waybill, 60)));
    }
    return json_({ ok: false, error: 'bad_request' });
  } catch (err) {
    return json_({ ok: false, error: 'server_error' });
  }
}

function createOrder_(d) {
  const name = clean_(d.name, 80), phone = clean_(d.phone, 20), wa = clean_(d.wa, 20);
  const gov = clean_(d.gov, 40), address = clean_(d.address, 300), note = clean_(d.note, 300);
  if (name.length < 3 || phone.length < 10 || !gov || address.length < 8) return { ok: false, error: 'invalid_data' };

  const items = (Array.isArray(d.items) ? d.items : []).slice(0, 60).map(function (i) {
    return { n: clean_(i.n, 120), q: Math.floor(Number(i.q)), p: Number(i.p) };
  }).filter(function (i) { return i.n && i.q >= 1 && i.q <= 100 && isFinite(i.p) && i.p >= 0; });
  if (!items.length) return { ok: false, error: 'empty_cart' };

  const total = items.reduce(function (a, i) { return a + i.p * i.q; }, 0);
  const deposit = Math.ceil(total * CONFIG.DEPOSIT_RATE);
  const itemsText = items.map(function (i) { return i.n + ' × ' + i.q + ' = ' + (i.p * i.q); }).join('\n');

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = ensureSheet_();
    const id = 'SH-' + ('0000' + sheet.getLastRow()).slice(-4);

    let receiptUrl = '', blob = null;
    if (d.receipt && d.receipt.b64 && /^image\/(jpeg|png|webp)$/.test(d.receipt.mime || '') && d.receipt.b64.length < 7000000) {
      const ext = d.receipt.mime.split('/')[1];
      blob = Utilities.newBlob(Utilities.base64Decode(d.receipt.b64), d.receipt.mime, id + '-receipt.' + ext);
      receiptUrl = receiptsFolder_().createFile(blob).getUrl();
    }

    const date = Utilities.formatDate(new Date(), CONFIG.TZ, 'yyyy-MM-dd HH:mm');
    sheet.appendRow([id, date, safe_(name), safe_(phone), safe_(wa), safe_(gov), safe_(address),
                     safe_(note), safe_(itemsText), total, deposit, total - deposit, receiptUrl, STATUSES[0], '', JSON.stringify(items)]);

    notify_({ id: id, date: date, name: name, phone: phone, wa: wa, gov: gov, address: address, note: note,
              items: itemsText, total: total, deposit: deposit, receiptUrl: receiptUrl }, blob);
    return { ok: true, id: id, deposit: deposit, total: total };
  } finally {
    lock.releaseLock();
  }
}

function notify_(o, blob) {
  if (!CONFIG.NOTIFY_EMAIL || CONFIG.NOTIFY_EMAIL.indexOf('@') < 0) return;
  const rows = [
    ['رقم الطلب', o.id], ['التاريخ', o.date], ['الاسم', o.name], ['التليفون', o.phone],
    ['واتساب', o.wa || '-'], ['المحافظة', o.gov], ['العنوان', o.address], ['ملاحظات', o.note || '-'],
    ['المنتجات', o.items], ['الإجمالي', o.total + ' جنيه'], ['العربون المحوّل', o.deposit + ' جنيه'],
    ['المتبقي عند الاستلام', (o.total - o.deposit) + ' جنيه']
  ];
  const html = '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.8">' +
    '<h2>طلب جديد من موقع شيتاكي — ' + esc_(o.id) + '</h2><table cellpadding="6" style="border-collapse:collapse">' +
    rows.map(function (r) {
      return '<tr><td style="border:1px solid #ddd;background:#f6f6f6"><b>' + esc_(r[0]) + '</b></td>' +
             '<td style="border:1px solid #ddd;white-space:pre-line">' + esc_(String(r[1])) + '</td></tr>';
    }).join('') + '</table>' +
    (o.receiptUrl ? '<p>صورة الإيصال مرفقة، ومحفوظة أيضًا في <a href="' + esc_(o.receiptUrl) + '">Drive</a>.</p>' : '<p>لم تُرفق صورة إيصال.</p>') +
    '<p><a href="' + SpreadsheetApp.getActive().getUrl() + '">فتح شيت الطلبات</a></p></div>';
  const opts = { to: CONFIG.NOTIFY_EMAIL, subject: 'طلب جديد ' + o.id + ' - ' + o.name + ' - ' + o.total + ' جنيه', htmlBody: html };
  if (blob) opts.attachments = [blob];
  MailApp.sendEmail(opts);
}

function listOrders_() {
  const sheet = ensureSheet_();
  const vals = sheet.getDataRange().getValues();
  const orders = vals.slice(1).map(function (r) {
    const o = {};
    KEYS.forEach(function (k, i) { if (k !== 'itemsJson') o[k] = r[i] instanceof Date ? Utilities.formatDate(r[i], CONFIG.TZ, 'yyyy-MM-dd HH:mm') : r[i]; });
    return o;
  }).reverse();
  return { ok: true, orders: orders, statuses: STATUSES };
}

function setStatus_(d) {
  if (STATUSES.indexOf(d.status) < 0) return { ok: false, error: 'bad_status' };
  return setField_(d.id, 'status', d.status);
}

function setField_(id, key, value) {
  const sheet = ensureSheet_();
  const col = KEYS.indexOf(key) + 1;
  const ids = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (ids[i][0] === id) { sheet.getRange(i + 2, col).setValue(safe_(value)); return { ok: true }; }
  }
  return { ok: false, error: 'not_found' };
}

/** تتبع الطلب للعميلة: لازم رقم الطلب + آخر 10 أرقام من التليفون */
function track_(d) {
  const id = clean_(d.id, 20).toUpperCase(), ph = digits_(d.phone);
  if (!id || ph.length < 10) return { ok: false, error: 'not_found' };
  const vals = ensureSheet_().getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    const r = vals[i];
    if (String(r[0]).toUpperCase() === id && digits_(r[3]).slice(-10) === ph.slice(-10)) {
      let items = [];
      try { items = JSON.parse(r[15]); } catch (e) {}
      return { ok: true, order: { id: r[0], date: String(r[1]), name: r[2], phone: r[3], gov: r[5], address: r[6],
               note: r[7], items: items, total: r[9], deposit: r[10], status: r[13], waybill: r[14] } };
    }
  }
  return { ok: false, error: 'not_found' };
}

function ensureSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.SHEET_NAME);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#2b5340').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange('D:E').setNumberFormat('@');
    sh.getRange('I:I').setWrap(true);
    sh.setRightToLeft(true);
  }
  return sh;
}

function receiptsFolder_() {
  const it = DriveApp.getFoldersByName(CONFIG.RECEIPTS_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.RECEIPTS_FOLDER);
}

function digits_(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
function clean_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max); }
function safe_(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }   // منع حقن المعادلات في الشيت
function esc_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
