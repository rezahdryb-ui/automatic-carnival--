/**
 * سامانه خرجی پرسنل آداسا
 * Google Apps Script backend
 *
 * ابتدا Script Properties را تنظیم کنید:
 * SPREADSHEET_ID = شناسه فایل Google Sheets
 * GOOGLE_CLIENT_ID = OAuth 2.0 Web client ID
 * ADMIN_EMAIL = rezahdryb@gmail.com
 */
const CFG = {
  ADMIN_EMAIL: 'rezahdryb@gmail.com',
  SHEETS: {
    users: 'کاربران',
    personnel: 'پرسنل',
    invoices: 'فاکتورها',
    expenses: 'خرجی‌ها'
  }
};

function doGet() {
  return json_({ok:true, service:'Adasa Personnel Expense API', version:'1.0'});
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const user = authenticate_(body.credential);
    const action = String(body.action || '');
    const result = dispatch_(action, body, user);
    return json_(Object.assign({ok:true}, result || {}));
  } catch (err) {
    return json_({ok:false, error: err && err.message ? err.message : 'خطای سرور'});
  }
}

function dispatch_(action, b, user) {
  const adminOnly = ['listUsers','addUser','removeUser','addPersonnel'];
  if (adminOnly.indexOf(action) >= 0 && !user.admin) throw new Error('فقط مدیر سامانه اجازه انجام این کار را دارد');

  switch (action) {
    case 'ping': return {email:user.email, admin:user.admin};
    case 'getPersonnel': return {list: readRows_(CFG.SHEETS.personnel)};
    case 'getInvoices': return {list: filterDates_(readRows_(CFG.SHEETS.invoices), b.from, b.to)};
    case 'getExpenses': return {list: filterDates_(readRows_(CFG.SHEETS.expenses), b.from, b.to)};
    case 'addInvoice':
      append_(CFG.SHEETS.invoices, [new Date(), user.email, clean_(b.date), clean_(b.supplier), clean_(b.desc), amount_(b.amount)]);
      return {};
    case 'addExpense': {
      const code = clean_(b.code);
      const p = readRows_(CFG.SHEETS.personnel).find(x => String(x.code) === code);
      if (!p) throw new Error('کد پرسنلی معتبر نیست');
      append_(CFG.SHEETS.expenses, [new Date(), user.email, clean_(b.date), code, p.name, clean_(b.desc), amount_(b.amount)]);
      return {};
    }
    case 'addPersonnel': {
      const code = clean_(b.code), name = clean_(b.name);
      if (!code || !name) throw new Error('کد و نام الزامی است');
      const list = readRows_(CFG.SHEETS.personnel);
      if (list.some(x => String(x.code) === code)) throw new Error('این کد پرسنلی قبلاً ثبت شده است');
      append_(CFG.SHEETS.personnel, [code, name]);
      return {};
    }
    case 'listUsers': return {list: readRows_(CFG.SHEETS.users)};
    case 'addUser': {
      const email = clean_(b.email).toLowerCase();
      if (!/^\S+@gmail\.com$/i.test(email)) throw new Error('فقط آدرس Gmail معتبر پذیرفته می‌شود');
      if (email === CFG.ADMIN_EMAIL) throw new Error('این حساب مدیر اصلی است');
      const users = readRows_(CFG.SHEETS.users);
      if (users.some(x => String(x.email).toLowerCase() === email)) throw new Error('این کاربر قبلاً اضافه شده است');
      append_(CFG.SHEETS.users, [email, 'فعال', new Date()]);
      return {};
    }
    case 'removeUser': {
      const email = clean_(b.email).toLowerCase();
      if (email === CFG.ADMIN_EMAIL) throw new Error('حذف مدیر اصلی مجاز نیست');
      const sh = sheet_(CFG.SHEETS.users);
      const values = sh.getDataRange().getValues();
      for (let i=values.length-1;i>=1;i--) {
        if (String(values[i][0]).toLowerCase() === email) { sh.deleteRow(i+1); return {}; }
      }
      throw new Error('کاربر پیدا نشد');
    }
    default: throw new Error('درخواست ناشناخته است');
  }
}

function authenticate_(idToken) {
  if (!idToken) throw new Error('ابتدا با حساب Google وارد شوید');
  const props = PropertiesService.getScriptProperties();
  const clientId = props.getProperty('GOOGLE_CLIENT_ID');
  if (!clientId) throw new Error('تنظیم GOOGLE_CLIENT_ID انجام نشده است');
  const url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
  const response = UrlFetchApp.fetch(url, {muteHttpExceptions:true});
  if (response.getResponseCode() !== 200) throw new Error('توکن ورود Google معتبر یا منقضی شده است');
  const claims = JSON.parse(response.getContentText());
  if (claims.aud !== clientId || claims.email_verified !== 'true') throw new Error('اعتبارسنجی حساب Google ناموفق بود');
  const email = String(claims.email || '').toLowerCase();
  if (!email) throw new Error('ایمیل حساب Google دریافت نشد');
  const admin = email === CFG.ADMIN_EMAIL;
  if (!admin) {
    const allowed = readRows_(CFG.SHEETS.users).some(x =>
      String(x.email).toLowerCase() === email && String(x.status).toLowerCase() === 'فعال');
    if (!allowed) throw new Error('این حساب توسط مدیر برای استفاده از سامانه مجاز نشده است');
  }
  return {email, admin};
}

function setupDatabase() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('ابتدا SPREADSHEET_ID را در Script Properties وارد کنید');
  const ss = SpreadsheetApp.openById(id);
  ensureSheet_(ss, CFG.SHEETS.users, ['email','status','createdAt']);
  ensureSheet_(ss, CFG.SHEETS.personnel, ['code','name']);
  ensureSheet_(ss, CFG.SHEETS.invoices, ['createdAt','user','date','supplier','desc','amount']);
  ensureSheet_(ss, CFG.SHEETS.expenses, ['createdAt','user','date','code','pname','desc','amount']);
  const users = ss.getSheetByName(CFG.SHEETS.users);
  if (!users.getRange(2,1).getValue()) users.appendRow([CFG.ADMIN_EMAIL,'مدیر',new Date()]);
  return 'ساختار پایگاه داده آماده شد';
}

function getSetupInstructions() {
  return 'در Project Settings > Script Properties سه مقدار SPREADSHEET_ID، GOOGLE_CLIENT_ID و ADMIN_EMAIL را تنظیم کنید. سپس setupDatabase را یک بار اجرا کنید.';
}

function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('شناسه Google Sheets در Script Properties تنظیم نشده است');
  return SpreadsheetApp.openById(id);
}
function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('برگه ' + name + ' وجود ندارد؛ تابع setupDatabase را اجرا کنید');
  return sh;
}
function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
}
function readRows_(name) {
  const values = sheet_(name).getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  return values.slice(1).filter(r => r.some(v => v !== '')).map(r => {
    const o = {};
    headers.forEach((h,i) => o[h] = r[i] instanceof Date ? Utilities.formatDate(r[i], Session.getScriptTimeZone(), 'yyyy-MM-dd') : r[i]);
    return o;
  });
}
function append_(name, row) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try { sheet_(name).appendRow(row); } finally { lock.releaseLock(); }
}
function filterDates_(rows, from, to) {
  return rows.filter(r => (!from || String(r.date) >= String(from)) && (!to || String(r.date) <= String(to)));
}
function amount_(v) {
  const n = Number(String(v).replace(/[^0-9.-]/g,''));
  if (!Number.isFinite(n) || n <= 0) throw new Error('مبلغ باید عددی بزرگ‌تر از صفر باشد');
  return Math.round(n);
}
function clean_(v) {
  return String(v == null ? '' : v).trim().slice(0,500);
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}