/*******************************************************
 * POS Apps Script - Sprint 13
 * Finalisasi, Pemeriksaan Sistem, Backup, dan Hardening Ringan
 *
 * Sprint ini mempertahankan fitur Sprint 1:
 * - Login Admin/Kasir
 * - Session token
 * - Kasir wajib buka shift/input uang awal laci
 *
 * Tambahan Sprint 2:
 * - Layout aplikasi lebih rapi
 * - Sidebar Admin dan Kasir bisa tampil/sembunyi
 * - Navigasi halaman placeholder sesuai role
 *
 * Tambahan Sprint 5:
 * - Stok Bahan Baku aktif
 *
 * Tambahan Sprint 6:
 * - Produk, kategori, foto, resep/BOM, HPP, dan stok tersedia aktif
 *
 * Tambahan Sprint 7:
 * - Halaman Kasir, keranjang, diskon, pembayaran, simpan pesanan, KDS awal
 *
 * Tambahan Sprint 8:
 * - Pesanan Aktif 2 kolom, Bayar/Edit, Update Pesanan, KDS takaran resep, Selesai
 *
 * Tambahan Sprint 9:
 * - Dashboard Admin asli, filter periode/metode bayar, Pengeluaran aktif, CSV/print
 *
 * Tambahan Sprint 10:
 * - Laporan harian kasir, expected cash drawer, tutup shift, dan selisih uang laci
 *
 * Sprint 18:
 * - Perbaiki Struktur Database tidak lagi mengisi ulang data contoh.
 * - Reset Data Operasional aman untuk mulai dari nol.
 *
 * Sprint 19:
 * - Koreksi Pengeluaran manual.
 * - Batalkan Pengeluaran manual.
 * - Koreksi Modal Awal.
 * - Kolom audit koreksi.
 *
 * Sprint 20:
 * - Target Alokasi harian/mingguan/bulanan.
 * - Stok total biaya pembelian memakai format titik.
 * - Resep/BOM memakai satuan kecil otomatis: g/ml/pcs, tanpa dropdown satuan.
 *
 * Sprint 21:
 * - Restock bahan baku otomatis dihitung dari HPP bahan terpakai.
 * - Tambah mode Input Stok Awal tanpa masuk Pengeluaran.
 * - Target manual Restock Bahan tidak dihitung ganda karena diganti otomatis.
 *******************************************************/

const APP = {
  NAME: 'POS Kasir UMKM',
  VERSION: '0.22.0-rounded-cash-allocation-patch',
  ROOT_PATH: 'pos',
  TIMEZONE: 'Asia/Jakarta',
  DRIVE_FOLDER_NAME: 'POS Kasir Assets',
  FIREBASE_DB_URL: 'https://sistem-pos-kasir-53027-default-rtdb.asia-southeast1.firebasedatabase.app',
};

const THEME = {
  primary: '#272727',
  accent: '#D4AA7D',
  soft: '#EFD09E',
};

const ROLES = {
  ADMIN: 'Admin',
  CASHIER: 'Kasir',
};

const SHIFT_STATUS = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
};

const SESSION_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

const SHEETS = {
  SETTINGS: {
    name: 'Settings',
    headers: ['key', 'value', 'description', 'updated_at'],
  },
  USERS: {
    name: 'Users',
    headers: ['user_id', 'username', 'password_hash', 'role', 'status', 'last_login', 'created_at', 'updated_at'],
  },
  SESSIONS: {
    name: 'Sessions',
    headers: ['session_id', 'token', 'user_id', 'username', 'role', 'status', 'created_at', 'last_seen_at', 'expired_at'],
  },
  CATEGORIES: {
    name: 'Categories',
    headers: ['category_id', 'category_name', 'status', 'created_at', 'updated_at'],
  },
  PRODUCTS: {
    name: 'Products',
    headers: [
      'product_id', 'product_name', 'category_id', 'category_name',
      'price', 'hpp', 'profit_per_item', 'margin_percent',
      'stock_mode', 'stock_qty', 'available_qty', 'min_stock',
      'photo_file_id', 'photo_url', 'status', 'created_at', 'updated_at'
    ],
  },
  MATERIALS: {
    name: 'Materials',
    headers: [
      'material_id', 'material_name', 'main_unit', 'base_unit',
      'stock_display_qty', 'stock_base_qty', 'avg_cost_per_base_unit',
      'min_stock_base_qty', 'status', 'created_at', 'updated_at'
    ],
  },
  PRODUCT_RECIPES: {
    name: 'ProductRecipes',
    headers: ['recipe_id', 'product_id', 'material_id', 'material_name', 'qty_used', 'unit_used', 'qty_used_base', 'cost_per_unit', 'total_cost', 'created_at', 'updated_at'],
  },
  STOCK_LOGS: {
    name: 'StockLogs',
    headers: [
      'stock_log_id', 'material_id', 'material_name', 'type', 'mode',
      'qty_input', 'unit_input', 'qty_base', 'stock_before_base', 'stock_after_base',
      'total_cost', 'cost_per_base_unit', 'source', 'note', 'created_by', 'created_at'
    ],
  },
  EXPENSES: {
    name: 'Expenses',
    headers: ['expense_id', 'date_time', 'category', 'amount', 'source', 'description', 'material_id', 'material_name', 'qty', 'unit', 'stock_log_id', 'created_by', 'created_at', 'updated_at'],
  },
  TRANSACTIONS: {
    name: 'Transactions',
    headers: [
      'transaction_id', 'invoice_no', 'shift_id', 'date_time',
      'cashier_id', 'cashier_name', 'customer_name', 'table_name', 'order_note',
      'subtotal', 'discount_type', 'discount_value', 'discount_amount',
      'grand_total', 'payment_method', 'paid_amount', 'change_amount',
      'payment_status', 'kitchen_status', 'created_at', 'updated_at'
    ],
  },
  TRANSACTION_ITEMS: {
    name: 'TransactionItems',
    headers: ['item_id', 'transaction_id', 'invoice_no', 'product_id', 'product_name', 'qty', 'unit_price', 'hpp_per_item', 'subtotal', 'item_note', 'created_at'],
  },
  PAYMENTS: {
    name: 'Payments',
    headers: ['payment_id', 'transaction_id', 'invoice_no', 'payment_method', 'amount', 'paid_amount', 'change_amount', 'status', 'created_at'],
  },
  ORDERS: {
    name: 'Orders',
    headers: [
      'order_id', 'order_no', 'shift_id', 'created_at', 'updated_at',
      'cashier_id', 'cashier_name', 'customer_name', 'table_name', 'order_note',
      'subtotal', 'discount_type', 'discount_value', 'discount_amount', 'grand_total',
      'payment_status', 'kitchen_status', 'source'
    ],
  },
  ORDER_ITEMS: {
    name: 'OrderItems',
    headers: ['order_item_id', 'order_id', 'product_id', 'product_name', 'qty', 'unit_price', 'item_note', 'kitchen_status', 'created_at'],
  },
  KDS: {
    name: 'KDS',
    headers: ['kds_id', 'order_id', 'order_no', 'table_name', 'customer_name', 'kitchen_status', 'created_at', 'done_at'],
  },
  KDS_ITEMS: {
    name: 'KDSItems',
    headers: ['kds_item_id', 'kds_id', 'product_id', 'product_name', 'qty', 'recipe_summary', 'status', 'created_at'],
  },
  RESERVED_STOCK: {
    name: 'ReservedStock',
    headers: ['reserve_id', 'order_id', 'product_id', 'material_id', 'qty_reserved', 'unit', 'status', 'created_at', 'updated_at'],
  },
  SHIFTS: {
    name: 'Shifts',
    headers: ['shift_id', 'cashier_id', 'cashier_name', 'opening_cash', 'opening_time', 'closing_cash', 'expected_cash', 'cash_difference', 'status', 'note', 'created_at', 'closed_at'],
  },
  ACTIVITY_LOGS: {
    name: 'ActivityLogs',
    headers: ['activity_id', 'date_time', 'user_id', 'username', 'role', 'module', 'action', 'detail'],
  },
  CHART_OF_ACCOUNTS: {
    name: 'ChartOfAccounts',
    headers: ['account_id', 'account_code', 'account_name', 'account_type', 'normal_balance', 'is_system', 'status'],
  },
  JOURNAL_ENTRIES: {
    name: 'JournalEntries',
    headers: ['journal_id', 'date_time', 'source', 'source_id', 'description', 'created_by', 'created_at'],
  },
  JOURNAL_LINES: {
    name: 'JournalLines',
    headers: ['line_id', 'journal_id', 'account_code', 'account_name', 'debit', 'credit', 'created_at'],
  },
  OPENING_BALANCES: {
    name: 'OpeningBalances',
    headers: ['opening_id', 'date', 'cash_opening', 'bank_opening', 'qris_opening', 'inventory_opening', 'equipment_opening', 'prepaid_opening', 'liability_opening', 'owner_capital', 'note', 'created_by', 'created_at'],
  },
  EQUITY_TRANSACTIONS: {
    name: 'EquityTransactions',
    headers: ['equity_id', 'date_time', 'type', 'amount', 'cash_account', 'description', 'created_by', 'created_at', 'status'],
  },
  PAYMENT_RECONCILIATION: {
    name: 'PaymentReconciliation',
    headers: ['recon_id', 'transaction_id', 'invoice_no', 'payment_method', 'amount', 'status', 'settlement_date', 'note', 'created_at', 'updated_at'],
  },
  ALLOCATION_TARGETS: {
    name: 'AllocationTargets',
    headers: ['target_id', 'target_name', 'category', 'frequency', 'amount', 'daily_amount', 'weekly_amount', 'monthly_amount', 'status', 'note', 'created_by', 'created_at', 'updated_at'],
  },
};

function doGet() {
  return HtmlService
    .createTemplateFromFile('index')
    .evaluate()
    .setTitle(APP.NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('POS Kasir')
    .addItem('Setup / Update Database', 'setupDatabase')
    .addItem('Sync Awal Firebase', 'syncInitialDataToFirebase')
    .addSeparator()
    .addItem('Tes Izin Drive', 'mintaIzinDrive')
    .addItem('Tes Izin Firebase', 'mintaIzinFirebase')
    .addSeparator()
    .addItem('Reset Sessions', 'resetSessions')
    .addToUi();
}

/*******************************************************
 * SETUP DATABASE
 *******************************************************/

function setupDatabase() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    Object.keys(SHEETS).forEach(function (key) {
      ensureSheet_(SHEETS[key].name, SHEETS[key].headers);
    });

    seedSettings_();
    seedDefaultUsers_();
    seedDefaultCategories_();
    seedChartOfAccounts_();
    ensureSprint19CorrectionColumns_();
    ensureSprint20AllocationColumns_();

    const folderId = ensureAssetsFolder_();
    upsertSetting_('drive_assets_folder_id', folderId, 'Folder Google Drive untuk logo toko dan foto produk.');

    writeActivityLog_({
      user_id: 'SYSTEM',
      username: 'system',
      role: 'system',
      module: 'Setup',
      action: 'SETUP_DATABASE',
      detail: 'Database POS berhasil dibuat / diperbarui.',
    });

    const firebaseResult = safeSyncInitialDataToFirebase_();

    return ok_({
      message: 'Setup database berhasil.',
      folderId: folderId,
      firebase: firebaseResult,
    });
  } catch (err) {
    return fail_('Setup database gagal: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}


function repairDatabaseStructureOnly_() {
  Object.keys(SHEETS).forEach(function (key) {
    ensureSheet_(SHEETS[key].name, SHEETS[key].headers);
  });
  ensureSprint19CorrectionColumns_();
  ensureSprint20AllocationColumns_();

  const folderId = ensureAssetsFolder_();
  if (getSpreadsheet_().getSheetByName(SHEETS.SETTINGS.name)) {
    // Hanya setting teknis yang wajib agar upload Drive tetap berjalan.
    // Tidak mengisi ulang kategori, produk, bahan, transaksi, atau akun contoh.
    upsertSetting_('drive_assets_folder_id', folderId, 'Folder Google Drive untuk logo toko dan foto produk.');
    upsertSetting_('app_version', APP.VERSION, 'Versi aplikasi.');
  }

  return folderId;
}

function clearSheetDataRows_(sheetName) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet) return 0;
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  if (lastRow <= 1) return 0;
  const rows = lastRow - 1;
  sheet.getRange(2, 1, rows, lastCol).clearContent();
  return rows;
}

function resetOperationalData_(session) {
  const keepSheets = [
    SHEETS.USERS.name,
    SHEETS.SETTINGS.name,
    SHEETS.CHART_OF_ACCOUNTS.name,
    SHEETS.ALLOCATION_TARGETS.name,
  ];

  const resetOrder = [
    SHEETS.CATEGORIES.name,
    SHEETS.PRODUCTS.name,
    SHEETS.MATERIALS.name,
    SHEETS.PRODUCT_RECIPES.name,
    SHEETS.STOCK_LOGS.name,
    SHEETS.EXPENSES.name,
    SHEETS.TRANSACTIONS.name,
    SHEETS.TRANSACTION_ITEMS.name,
    SHEETS.PAYMENTS.name,
    SHEETS.ORDERS.name,
    SHEETS.ORDER_ITEMS.name,
    SHEETS.KDS.name,
    SHEETS.KDS_ITEMS.name,
    SHEETS.RESERVED_STOCK.name,
    SHEETS.SHIFTS.name,
    SHEETS.JOURNAL_ENTRIES.name,
    SHEETS.JOURNAL_LINES.name,
    SHEETS.OPENING_BALANCES.name,
    SHEETS.EQUITY_TRANSACTIONS.name,
    SHEETS.PAYMENT_RECONCILIATION.name,
    SHEETS.ACTIVITY_LOGS.name,
  ].filter(function (name) { return keepSheets.indexOf(name) === -1; });

  const cleared = {};
  resetOrder.forEach(function (sheetName) {
    cleared[sheetName] = clearSheetDataRows_(sheetName);
  });

  writeActivityLog_({
    user_id: session.user_id,
    username: session.username,
    role: session.role,
    module: 'System',
    action: 'RESET_OPERATIONAL_DATA',
    detail: 'Admin mengosongkan data operasional. Users, Settings, dan ChartOfAccounts dipertahankan.',
  });

  // Put root data baru ke Firebase agar data lama di Firebase ikut kosong.
  const firebaseResult = safeSyncInitialDataToFirebase_();

  return {
    message: 'Data operasional berhasil dikosongkan. Users, Settings, dan COA tetap dipertahankan.',
    cleared: cleared,
    firebase: firebaseResult,
    report: buildSystemHealthReport_(),
  };
}

function mintaIzinDrive() {
  const folderId = ensureAssetsFolder_();
  return ok_({ message: 'Izin Drive OK.', folderId: folderId });
}

function mintaIzinFirebase() {
  const payload = {
    app: APP.NAME,
    version: APP.VERSION,
    checkedAt: now_(),
  };
  return firebasePut_('/system/connection_test', payload);
}

function resetSessions() {
  const sheet = getSpreadsheet_().getSheetByName(SHEETS.SESSIONS.name);
  if (!sheet) return ok_({ message: 'Sheet Sessions belum ada.' });
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }
  return ok_({ message: 'Semua session berhasil dihapus.' });
}

/*******************************************************
 * DATA AWAL UI
 *******************************************************/

function getInitialAppData() {
  return ok_({
    app: publicApp_(),
    theme: THEME,
    settings: getSettingsObject_(),
    firebase: {
      databaseURL: APP.FIREBASE_DB_URL,
      rootPath: APP.ROOT_PATH,
    },
  });
}

function getAppState(token) {
  try {
    const settings = getSettingsObject_();

    if (!token) {
      return ok_({
        authenticated: false,
        settings: settings,
        app: publicApp_(),
      });
    }

    const session = getValidSessionByToken_(token);
    if (!session) {
      return ok_({
        authenticated: false,
        settings: settings,
        app: publicApp_(),
      });
    }

    touchSession_(token);

    const user = {
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      status: 'active',
    };

    const activeShift = session.role === ROLES.CASHIER ? getActiveShiftForUser_(session.user_id) : null;

    return ok_({
      authenticated: true,
      app: publicApp_(),
      settings: settings,
      user: user,
      activeShift: activeShift ? cleanShiftForClient_(activeShift) : null,
    });
  } catch (err) {
    return fail_('Gagal memuat state aplikasi: ' + err.message, err);
  }
}

/*******************************************************
 * AUTHENTICATION
 *******************************************************/

function loginUser(username, password) {
  try {
    username = String(username || '').trim();
    password = String(password || '');

    if (!username) return fail_('Username wajib diisi.');
    if (!password) return fail_('Password wajib diisi.');

    const users = getRowsAsObjects_(SHEETS.USERS.name);
    const user = users.find(function (u) {
      return String(u.username).toLowerCase() === username.toLowerCase();
    });

    if (!user) return fail_('Akun tidak ditemukan.');
    const userStatus = normalizeStatus_(user.status || 'active');
    const userRole = normalizeRole_(user.role);
    if (userStatus !== 'active') return fail_('Akun ini sedang nonaktif.');
    if (!userRole) return fail_('Role akun tidak valid. Hubungi Admin.');

    const inputHash = hashPassword_(password);
    if (String(user.password_hash) !== inputHash) return fail_('Password salah.');

    const sessionUser = Object.assign({}, user, {
      role: userRole,
      status: userStatus,
    });

    const token = createSession_(sessionUser);
    updateUserLastLogin_(user.user_id);

    writeActivityLog_({
      user_id: user.user_id,
      username: user.username,
      role: userRole,
      module: 'Auth',
      action: 'LOGIN',
      detail: 'User berhasil login.',
    });

    const activeShift = userRole === ROLES.CASHIER ? getActiveShiftForUser_(user.user_id) : null;

    try {
      syncPublicUsersToFirebase_();
    } catch (syncErr) {
      console.error('Firebase sync users gagal saat login, tetapi login tetap dilanjutkan.', syncErr);
    }

    return ok_({
      message: 'Login berhasil.',
      token: token,
      user: publicUser_(sessionUser),
      activeShift: activeShift ? cleanShiftForClient_(activeShift) : null,
      settings: getSettingsObject_(),
    });
  } catch (err) {
    return fail_('Login gagal: ' + err.message, err);
  }
}

function logoutUser(token) {
  try {
    if (token) deactivateSession_(token);
    return ok_({ message: 'Logout berhasil.' });
  } catch (err) {
    return fail_('Logout gagal: ' + err.message, err);
  }
}

function createSession_(user) {
  const token = 'TOK-' + Utilities.getUuid();
  const createdAt = now_();
  const expiredAt = addHours_(new Date(), 24);

  appendObject_(SHEETS.SESSIONS.name, {
    session_id: generateId_('SES'),
    token: token,
    user_id: user.user_id,
    username: user.username,
    role: user.role,
    status: SESSION_STATUS.ACTIVE,
    created_at: createdAt,
    last_seen_at: createdAt,
    expired_at: expiredAt,
  });

  return token;
}

function getValidSessionByToken_(token) {
  const sessions = getRowsAsObjects_(SHEETS.SESSIONS.name);
  const session = sessions.find(function (s) {
    return String(s.token) === String(token) && String(s.status).trim().toLowerCase() === SESSION_STATUS.ACTIVE;
  });

  if (!session) return null;

  const expiredAt = parseDateTime_(session.expired_at);
  if (expiredAt && expiredAt.getTime() < new Date().getTime()) {
    deactivateSession_(token);
    return null;
  }

  const users = getRowsAsObjects_(SHEETS.USERS.name);
  const user = users.find(function (u) { return String(u.user_id) === String(session.user_id); });
  const userStatus = user ? normalizeStatus_(user.status || 'active') : '';
  const userRole = user ? normalizeRole_(user.role) : '';
  const sessionRole = normalizeRole_(session.role);

  if (!user || userStatus !== 'active' || !userRole) {
    deactivateSession_(token);
    return null;
  }
  if (sessionRole && userRole !== sessionRole) {
    deactivateSession_(token);
    return null;
  }

  session.username = safeString_(user.username || session.username);
  session.role = userRole;
  session.status = userStatus;
  return session;
}

function touchSession_(token) {
  updateFirstMatch_(SHEETS.SESSIONS.name, 'token', token, {
    last_seen_at: now_(),
  });
}

function deactivateSession_(token) {
  updateFirstMatch_(SHEETS.SESSIONS.name, 'token', token, {
    status: SESSION_STATUS.INACTIVE,
    last_seen_at: now_(),
  });
}

function updateUserLastLogin_(userId) {
  updateFirstMatch_(SHEETS.USERS.name, 'user_id', userId, {
    last_login: now_(),
    updated_at: now_(),
  });
}

function publicUser_(user) {
  return {
    user_id: safeString_(user.user_id),
    username: safeString_(user.username),
    role: safeString_(normalizeRole_(user.role) || user.role),
    status: safeString_(normalizeStatus_(user.status) || user.status),
    last_login: safeString_(user.last_login || ''),
  };
}

/*******************************************************
 * SHIFT KASIR
 *******************************************************/

function openCashierShift(token, openingCash, note) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = getValidSessionByToken_(token);
    if (!session) return fail_('Session login tidak valid. Silakan login ulang.');
    if (session.role !== ROLES.CASHIER) return fail_('Hanya role Kasir yang bisa membuka shift.');

    openingCash = toNumber_(openingCash);
    note = String(note || '').trim();

    if (openingCash < 0) return fail_('Uang awal laci tidak boleh minus.');

    const existingShift = getActiveShiftForUser_(session.user_id);
    if (existingShift) {
      return ok_({
        message: 'Shift aktif sudah ada.',
        shift: cleanShiftForClient_(existingShift),
      });
    }

    const shift = {
      shift_id: generateId_('SFT'),
      cashier_id: session.user_id,
      cashier_name: session.username,
      opening_cash: openingCash,
      opening_time: now_(),
      closing_cash: '',
      expected_cash: openingCash,
      cash_difference: '',
      status: SHIFT_STATUS.OPEN,
      note: note,
      created_at: now_(),
      closed_at: '',
    };

    appendObject_(SHEETS.SHIFTS.name, shift);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Shift',
      action: 'OPEN_SHIFT',
      detail: 'Kasir membuka shift dengan uang awal laci Rp ' + formatRupiah_(openingCash),
    });

    try {
      firebasePut_('/shifts/' + shift.shift_id, shift);
    } catch (firebaseErr) {
      console.error('Firebase sync shift gagal, tetapi shift tetap berhasil dibuat.', firebaseErr);
    }

    return ok_({
      message: 'Shift kasir berhasil dibuka.',
      shift: cleanShiftForClient_(shift),
    });
  } catch (err) {
    return fail_('Gagal membuka shift: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function getActiveShiftForUser_(userId) {
  const shifts = getRowsAsObjects_(SHEETS.SHIFTS.name);
  const openShifts = shifts.filter(function (s) {
    return String(s.cashier_id) === String(userId) && String(s.status).toUpperCase() === SHIFT_STATUS.OPEN;
  });

  if (openShifts.length === 0) return null;
  return openShifts[openShifts.length - 1];
}

function cleanShiftForClient_(shift) {
  if (!shift) return null;
  return {
    shift_id: safeString_(shift.shift_id),
    cashier_id: safeString_(shift.cashier_id),
    cashier_name: safeString_(shift.cashier_name),
    opening_cash: toNumber_(shift.opening_cash),
    opening_time: safeString_(shift.opening_time),
    expected_cash: toNumber_(shift.expected_cash),
    status: safeString_(shift.status),
    note: safeString_(shift.note || ''),
    created_at: safeString_(shift.created_at || ''),
  };
}


/*******************************************************
 * PENGATURAN TOKO - SPRINT 3
 *******************************************************/

function getStoreSettings(token) {
  try {
    const session = requireAdminSession_(token);
    return ok_({
      settings: getSettingsObject_(),
      user: {
        user_id: session.user_id,
        username: session.username,
        role: session.role,
      },
    });
  } catch (err) {
    return fail_(err.message, err);
  }
}

function saveStoreSettings(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    payload = payload || {};

    const storeName = String(payload.store_name || '').trim();
    const storeAddress = String(payload.store_address || '').trim();
    const storePhone = String(payload.store_phone || '').trim();
    const receiptFooter = String(payload.receipt_footer || '').trim();
    const socialMedia = normalizeSocialMedia_(payload.social_media || []);

    if (storeName.length < 2) return fail_('Nama toko minimal 2 karakter.');
    if (storeName.length > 80) return fail_('Nama toko maksimal 80 karakter.');
    if (!storeAddress) return fail_('Alamat toko wajib diisi.');
    if (storeAddress.length > 200) return fail_('Alamat toko maksimal 200 karakter.');
    if (!storePhone) return fail_('Nomor HP toko wajib diisi.');
    if (!/^[0-9+\-\s()]{6,20}$/.test(storePhone)) return fail_('Nomor HP hanya boleh angka, +, spasi, tanda kurung, atau strip.');
    if (receiptFooter.length > 150) return fail_('Footer struk maksimal 150 karakter.');

    upsertSetting_('store_name', storeName, 'Nama toko yang tampil di login, header, struk, dan laporan.');
    upsertSetting_('store_address', storeAddress, 'Alamat toko.');
    upsertSetting_('store_phone', storePhone, 'Nomor HP/WhatsApp toko.');
    upsertSetting_('receipt_footer', receiptFooter, 'Footer struk.');
    upsertSetting_('social_media', JSON.stringify(socialMedia), 'JSON daftar sosial media toko.');

    if (payload.remove_logo === true) {
      upsertSetting_('store_logo_file_id', '', 'ID file logo toko di Google Drive.');
      upsertSetting_('store_logo_url', '', 'URL logo toko.');
    }

    if (payload.logo_data_url) {
      const logo = saveLogoToDrive_(payload.logo_data_url, payload.logo_file_name || 'logo-toko');
      upsertSetting_('store_logo_file_id', logo.fileId, 'ID file logo toko di Google Drive.');
      upsertSetting_('store_logo_url', logo.url, 'URL logo toko.');
    }

    const settings = getSettingsObject_();

    try {
      firebasePut_('/settings', settings);
    } catch (firebaseErr) {
      console.error('Firebase sync settings gagal, tetapi pengaturan tetap tersimpan.', firebaseErr);
    }

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Settings',
      action: 'UPDATE_STORE_SETTINGS',
      detail: 'Admin memperbarui identitas toko.',
    });

    return ok_({
      message: 'Pengaturan toko berhasil disimpan.',
      settings: settings,
    });
  } catch (err) {
    return fail_('Gagal menyimpan pengaturan toko: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function saveLogoToDrive_(dataUrl, fileName) {
  dataUrl = String(dataUrl || '');
  fileName = String(fileName || 'logo-toko').trim() || 'logo-toko';

  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/i);
  if (!match) {
    throw new Error('Format logo tidak valid. Gunakan JPG, PNG, atau WEBP.');
  }

  let mimeType = match[1].toLowerCase();
  if (mimeType === 'image/jpg') mimeType = 'image/jpeg';

  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.indexOf(mimeType) === -1) {
    throw new Error('Format logo harus JPG, PNG, atau WEBP.');
  }

  const base64 = match[3];
  const bytes = Utilities.base64Decode(base64);
  const maxBytes = 2 * 1024 * 1024;
  if (bytes.length > maxBytes) {
    throw new Error('Ukuran logo maksimal 2MB.');
  }

  const ext = mimeType === 'image/png' ? '.png' : (mimeType === 'image/webp' ? '.webp' : '.jpg');
  const safeName = fileName.replace(/[^a-zA-Z0-9._ -]/g, '').replace(/\.[^.]+$/, '') || 'logo-toko';
  const finalName = safeName + '-' + Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyyMMdd-HHmmss') + ext;
  const blob = Utilities.newBlob(bytes, mimeType, finalName);

  const folderId = ensureAssetsFolder_();
  const folder = DriveApp.getFolderById(folderId);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return {
    fileId: file.getId(),
    url: 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w400',
    driveUrl: file.getUrl(),
  };
}

function normalizeSocialMedia_(items) {
  if (typeof items === 'string') {
    try {
      items = JSON.parse(items);
    } catch (err) {
      items = [];
    }
  }

  if (!Array.isArray(items)) items = [];

  const allowed = ['Instagram', 'Facebook', 'WhatsApp', 'TikTok', 'YouTube', 'Twitter/X', 'Website'];
  const clean = [];

  items.forEach(function (item) {
    item = item || {};
    const platform = String(item.platform || '').trim();
    const value = String(item.value || '').trim();
    if (!platform && !value) return;
    if (allowed.indexOf(platform) === -1) return;
    if (value.length > 120) return;
    clean.push({ platform: platform, value: value });
  });

  return clean.slice(0, 10);
}

function requireAdminSession_(token) {
  const session = getValidSessionByToken_(token);
  if (!session) throw new Error('Session login tidak valid. Silakan login ulang.');
  if (session.role !== ROLES.ADMIN) throw new Error('Hanya Admin yang dapat mengakses fitur ini.');
  touchSession_(token);
  return session;
}



/*******************************************************
 * KELOLA AKUN - SPRINT 4
 *******************************************************/

function getUsersForAdmin(token) {
  try {
    requireAdminSession_(token);
    return ok_({
      users: getUsersForClient_(),
      stats: getUserStats_(),
    });
  } catch (err) {
    return fail_(err.message, err);
  }
}

function createUserByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    payload = payload || {};

    const username = normalizeUsername_(payload.username);
    const password = String(payload.password || '');
    const role = normalizeRole_(payload.role);
    const status = normalizeStatus_(payload.status || 'active');

    if (!username) return fail_('Username wajib diisi.');
    if (username.length < 3) return fail_('Username minimal 3 karakter.');
    if (username.length > 30) return fail_('Username maksimal 30 karakter.');
    if (!/^[a-zA-Z0-9._-]+$/.test(username)) return fail_('Username hanya boleh huruf, angka, titik, underscore, atau strip.');
    if (!password) return fail_('Password wajib diisi.');
    if (password.length < 6) return fail_('Password minimal 6 karakter.');
    if (!role) return fail_('Role wajib dipilih: Admin atau Kasir.');
    if (!status) return fail_('Status akun tidak valid.');

    const users = getRowsAsObjects_(SHEETS.USERS.name);
    const duplicate = users.some(function (u) {
      return normalizeUsername_(u.username).toLowerCase() === username.toLowerCase();
    });
    if (duplicate) return fail_('Username sudah digunakan. Gunakan username lain.');

    const newUser = {
      user_id: generateId_('USR'),
      username: username,
      password_hash: hashPassword_(password),
      role: role,
      status: status,
      last_login: '',
      created_at: now_(),
      updated_at: now_(),
    };

    appendObject_(SHEETS.USERS.name, newUser);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Users',
      action: 'CREATE_USER',
      detail: 'Admin membuat akun ' + username + ' dengan role ' + role + '.',
    });

    safeSyncUsersAfterChange_();

    return ok_({
      message: 'Akun berhasil dibuat.',
      users: getUsersForClient_(),
      stats: getUserStats_(),
    });
  } catch (err) {
    return fail_('Gagal membuat akun: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function updateUserByAdmin(token, userId, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    userId = String(userId || '').trim();
    payload = payload || {};

    if (!userId) return fail_('User ID tidak valid.');

    const users = getRowsAsObjects_(SHEETS.USERS.name);
    const target = users.find(function (u) { return String(u.user_id) === userId; });
    if (!target) return fail_('Akun tidak ditemukan.');

    const username = normalizeUsername_(payload.username);
    const role = normalizeRole_(payload.role);
    const status = normalizeStatus_(payload.status);
    const password = String(payload.password || '');

    if (!username) return fail_('Username wajib diisi.');
    if (username.length < 3) return fail_('Username minimal 3 karakter.');
    if (username.length > 30) return fail_('Username maksimal 30 karakter.');
    if (!/^[a-zA-Z0-9._-]+$/.test(username)) return fail_('Username hanya boleh huruf, angka, titik, underscore, atau strip.');
    if (!role) return fail_('Role wajib dipilih: Admin atau Kasir.');
    if (!status) return fail_('Status akun tidak valid.');
    if (password && password.length < 6) return fail_('Password baru minimal 6 karakter.');

    const duplicate = users.some(function (u) {
      return String(u.user_id) !== userId && normalizeUsername_(u.username).toLowerCase() === username.toLowerCase();
    });
    if (duplicate) return fail_('Username sudah digunakan akun lain.');

    if (String(session.user_id) === userId && role !== ROLES.ADMIN) {
      return fail_('Akun yang sedang login tidak boleh mengubah dirinya sendiri menjadi Kasir.');
    }

    if (String(session.user_id) === userId && status !== 'active') {
      return fail_('Akun yang sedang login tidak boleh menonaktifkan dirinya sendiri.');
    }

    if (wouldRemoveLastActiveAdmin_(userId, role, status)) {
      return fail_('Minimal harus ada 1 Admin aktif. Perubahan ini ditolak.');
    }

    const patch = {
      username: username,
      role: role,
      status: status,
      updated_at: now_(),
    };

    if (password) {
      patch.password_hash = hashPassword_(password);
    }

    const updated = updateFirstMatch_(SHEETS.USERS.name, 'user_id', userId, patch);
    if (!updated) return fail_('Gagal memperbarui akun.');

    // Jika role/status/password berubah, session aktif akun tersebut ikut dimatikan agar hak akses lama tidak tersisa.
    if (status !== 'active' || String(target.role || '') !== role || password) {
      deactivateSessionsByUserId_(userId);
    }

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Users',
      action: 'UPDATE_USER',
      detail: 'Admin memperbarui akun ' + username + '.',
    });

    safeSyncUsersAfterChange_();

    return ok_({
      message: 'Akun berhasil diperbarui.',
      users: getUsersForClient_(),
      stats: getUserStats_(),
    });
  } catch (err) {
    return fail_('Gagal memperbarui akun: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function setUserStatusByAdmin(token, userId, status) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    userId = String(userId || '').trim();
    status = normalizeStatus_(status);

    if (!userId) return fail_('User ID tidak valid.');
    if (!status) return fail_('Status akun tidak valid.');

    const users = getRowsAsObjects_(SHEETS.USERS.name);
    const target = users.find(function (u) { return String(u.user_id) === userId; });
    if (!target) return fail_('Akun tidak ditemukan.');

    if (String(session.user_id) === userId && status !== 'active') {
      return fail_('Akun yang sedang login tidak boleh menonaktifkan dirinya sendiri.');
    }

    if (wouldRemoveLastActiveAdmin_(userId, target.role, status)) {
      return fail_('Minimal harus ada 1 Admin aktif. Akun ini tidak boleh dinonaktifkan.');
    }

    updateFirstMatch_(SHEETS.USERS.name, 'user_id', userId, {
      status: status,
      updated_at: now_(),
    });

    if (status !== 'active') {
      deactivateSessionsByUserId_(userId);
    }

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Users',
      action: status === 'active' ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      detail: 'Admin mengubah status akun ' + target.username + ' menjadi ' + status + '.',
    });

    safeSyncUsersAfterChange_();

    return ok_({
      message: status === 'active' ? 'Akun berhasil diaktifkan.' : 'Akun berhasil dinonaktifkan.',
      users: getUsersForClient_(),
      stats: getUserStats_(),
    });
  } catch (err) {
    return fail_('Gagal mengubah status akun: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function getUsersForClient_() {
  return getRowsAsObjects_(SHEETS.USERS.name).map(function (u) {
    const role = normalizeRole_(u.role) || safeString_(u.role);
    const status = normalizeStatus_(u.status || 'active') || safeString_(u.status || 'active');
    return {
      user_id: safeString_(u.user_id),
      username: safeString_(u.username),
      role: role,
      status: status,
      last_login: safeString_(u.last_login || ''),
      created_at: safeString_(u.created_at || ''),
      updated_at: safeString_(u.updated_at || ''),
    };
  });
}

function getUserStats_() {
  const users = getUsersForClient_();
  return {
    total: users.length,
    active: users.filter(function (u) { return String(u.status).toLowerCase() === 'active'; }).length,
    inactive: users.filter(function (u) { return String(u.status).toLowerCase() !== 'active'; }).length,
    admins: users.filter(function (u) { return u.role === ROLES.ADMIN && String(u.status).toLowerCase() === 'active'; }).length,
    cashiers: users.filter(function (u) { return u.role === ROLES.CASHIER && String(u.status).toLowerCase() === 'active'; }).length,
  };
}

function normalizeUsername_(username) {
  return String(username || '').trim().replace(/\s+/g, '');
}

function normalizeRole_(role) {
  role = String(role || '').trim();
  if (role.toLowerCase() === 'admin') return ROLES.ADMIN;
  if (role.toLowerCase() === 'kasir') return ROLES.CASHIER;
  return '';
}

function normalizeStatus_(status) {
  status = String(status || '').trim().toLowerCase();
  if (status === 'active' || status === 'aktif') return 'active';
  if (status === 'inactive' || status === 'nonaktif' || status === 'disabled') return 'inactive';
  return '';
}

function wouldRemoveLastActiveAdmin_(targetUserId, newRole, newStatus) {
  const users = getRowsAsObjects_(SHEETS.USERS.name);
  const activeAdminsAfter = users.filter(function (u) {
    const isTarget = String(u.user_id) === String(targetUserId);
    const role = normalizeRole_(isTarget ? newRole : u.role);
    const status = normalizeStatus_(isTarget ? newStatus : u.status);
    return role === ROLES.ADMIN && String(status).toLowerCase() === 'active';
  });
  return activeAdminsAfter.length < 1;
}

function deactivateSessionsByUserId_(userId) {
  const sheet = getSpreadsheet_().getSheetByName(SHEETS.SESSIONS.name);
  if (!sheet || sheet.getLastRow() < 2) return;

  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });
  const userIdIndex = headers.indexOf('user_id');
  const statusIndex = headers.indexOf('status');
  const lastSeenIndex = headers.indexOf('last_seen_at');
  if (userIdIndex === -1 || statusIndex === -1) return;

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();
  values.forEach(function (row, i) {
    if (String(row[userIdIndex]) === String(userId)) {
      sheet.getRange(i + 2, statusIndex + 1).setValue(SESSION_STATUS.INACTIVE);
      if (lastSeenIndex !== -1) sheet.getRange(i + 2, lastSeenIndex + 1).setValue(now_());
    }
  });
}

function safeSyncUsersAfterChange_() {
  try {
    syncPublicUsersToFirebase_();
  } catch (firebaseErr) {
    console.error('Firebase sync users gagal, tetapi perubahan akun tetap tersimpan.', firebaseErr);
  }
}



/*******************************************************
 * STOK BAHAN BAKU - SPRINT 5
 *******************************************************/

function getMaterialsForAdmin(token) {
  try {
    requireAdminSession_(token);
    return ok_({
      materials: getMaterialsForClient_(),
      stats: getMaterialStats_(),
      units: getMaterialUnitOptions_(),
    });
  } catch (err) {
    return fail_(err.message, err);
  }
}

function createMaterialByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    payload = payload || {};

    const materialName = normalizeMaterialName_(payload.material_name);
    const mainUnit = normalizeUnit_(payload.main_unit);
    const baseUnit = getBaseUnit_(mainUnit);
    const minStockInput = toNumber_(payload.min_stock || 0);
    const minStockUnit = normalizeUnit_(payload.min_stock_unit || mainUnit);
    const status = normalizeStatus_(payload.status || 'active');

    if (!materialName) return fail_('Nama bahan wajib diisi.');
    if (materialName.length < 2) return fail_('Nama bahan minimal 2 karakter.');
    if (materialName.length > 80) return fail_('Nama bahan maksimal 80 karakter.');
    if (!mainUnit) return fail_('Satuan bahan wajib dipilih.');
    if (!status) return fail_('Status bahan tidak valid.');
    if (minStockInput < 0) return fail_('Stok minimum tidak boleh minus.');
    if (!isUnitAllowedForMain_(mainUnit, minStockUnit)) return fail_('Satuan stok minimum tidak sesuai dengan satuan utama bahan.');

    const rows = getRowsAsObjects_(SHEETS.MATERIALS.name);
    const duplicate = rows.some(function (m) {
      return normalizeMaterialName_(m.material_name).toLowerCase() === materialName.toLowerCase();
    });
    if (duplicate) return fail_('Nama bahan sudah ada. Gunakan nama lain agar stok tidak dobel.');

    const minStockBaseQty = convertToBaseQty_(minStockInput, minStockUnit);
    const material = {
      material_id: generateId_('MAT'),
      material_name: materialName,
      main_unit: mainUnit,
      base_unit: baseUnit,
      stock_display_qty: 0,
      stock_base_qty: 0,
      avg_cost_per_base_unit: 0,
      min_stock_base_qty: minStockBaseQty,
      status: status,
      created_at: now_(),
      updated_at: now_(),
    };

    appendObject_(SHEETS.MATERIALS.name, material);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Stock',
      action: 'CREATE_MATERIAL',
      detail: 'Admin menambah bahan ' + materialName + ' dengan satuan ' + mainUnit + '.',
    });

    safeSyncMaterialsAfterChange_();

    return ok_({
      message: 'Bahan berhasil ditambahkan.',
      materials: getMaterialsForClient_(),
      stats: getMaterialStats_(),
    });
  } catch (err) {
    return fail_('Gagal menambah bahan: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function updateMaterialByAdmin(token, materialId, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    materialId = String(materialId || '').trim();
    payload = payload || {};

    if (!materialId) return fail_('Material ID tidak valid.');

    const rows = getRowsAsObjects_(SHEETS.MATERIALS.name);
    const target = rows.find(function (m) { return String(m.material_id) === materialId; });
    if (!target) return fail_('Bahan tidak ditemukan.');

    const materialName = normalizeMaterialName_(payload.material_name);
    const status = normalizeStatus_(payload.status || target.status || 'active');
    const mainUnit = normalizeUnit_(target.main_unit);
    const minStockInput = toNumber_(payload.min_stock || 0);
    const minStockUnit = normalizeUnit_(payload.min_stock_unit || mainUnit);

    if (!materialName) return fail_('Nama bahan wajib diisi.');
    if (materialName.length < 2) return fail_('Nama bahan minimal 2 karakter.');
    if (materialName.length > 80) return fail_('Nama bahan maksimal 80 karakter.');
    if (!status) return fail_('Status bahan tidak valid.');
    if (minStockInput < 0) return fail_('Stok minimum tidak boleh minus.');
    if (!isUnitAllowedForMain_(mainUnit, minStockUnit)) return fail_('Satuan stok minimum tidak sesuai dengan satuan utama bahan.');

    const duplicate = rows.some(function (m) {
      return String(m.material_id) !== materialId && normalizeMaterialName_(m.material_name).toLowerCase() === materialName.toLowerCase();
    });
    if (duplicate) return fail_('Nama bahan sudah digunakan bahan lain.');

    const patch = {
      material_name: materialName,
      min_stock_base_qty: convertToBaseQty_(minStockInput, minStockUnit),
      status: status,
      updated_at: now_(),
    };

    const updated = updateFirstMatch_(SHEETS.MATERIALS.name, 'material_id', materialId, patch);
    if (!updated) return fail_('Gagal memperbarui bahan.');

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Stock',
      action: 'UPDATE_MATERIAL',
      detail: 'Admin memperbarui bahan ' + materialName + '.',
    });

    safeSyncMaterialsAfterChange_();

    return ok_({
      message: 'Bahan berhasil diperbarui.',
      materials: getMaterialsForClient_(),
      stats: getMaterialStats_(),
    });
  } catch (err) {
    return fail_('Gagal memperbarui bahan: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function setMaterialStatusByAdmin(token, materialId, status) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    materialId = String(materialId || '').trim();
    status = normalizeStatus_(status);

    if (!materialId) return fail_('Material ID tidak valid.');
    if (!status) return fail_('Status bahan tidak valid.');

    const rows = getRowsAsObjects_(SHEETS.MATERIALS.name);
    const target = rows.find(function (m) { return String(m.material_id) === materialId; });
    if (!target) return fail_('Bahan tidak ditemukan.');

    updateFirstMatch_(SHEETS.MATERIALS.name, 'material_id', materialId, {
      status: status,
      updated_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Stock',
      action: status === 'active' ? 'ACTIVATE_MATERIAL' : 'DEACTIVATE_MATERIAL',
      detail: 'Admin mengubah status bahan ' + target.material_name + ' menjadi ' + status + '.',
    });

    safeSyncMaterialsAfterChange_();

    return ok_({
      message: status === 'active' ? 'Bahan berhasil diaktifkan.' : 'Bahan berhasil dinonaktifkan.',
      materials: getMaterialsForClient_(),
      stats: getMaterialStats_(),
    });
  } catch (err) {
    return fail_('Gagal mengubah status bahan: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function restockMaterialByAdmin(token, materialId, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    materialId = String(materialId || '').trim();
    payload = payload || {};

    if (!materialId) return fail_('Material ID tidak valid.');

    const rows = getRowsAsObjects_(SHEETS.MATERIALS.name);
    const target = rows.find(function (m) { return String(m.material_id) === materialId; });
    if (!target) return fail_('Bahan tidak ditemukan.');

    const mode = String(payload.mode || 'ADD').trim().toUpperCase();
    const qtyInput = toNumber_(payload.qty_input);
    const unitInput = normalizeUnit_(payload.unit_input || target.main_unit);
    const totalCost = toNumber_(payload.total_cost || 0);
    const note = String(payload.note || '').trim();
    const mainUnit = normalizeUnit_(target.main_unit);

    if (mode !== 'ADD' && mode !== 'SET' && mode !== 'INITIAL') return fail_('Mode update stok tidak valid.');
    if (qtyInput <= 0 && (mode === 'ADD' || mode === 'INITIAL')) return fail_('Jumlah harus lebih dari 0.');
    if (qtyInput < 0 && mode === 'SET') return fail_('Jumlah stok fisik tidak boleh minus.');
    if (!isUnitAllowedForMain_(mainUnit, unitInput)) return fail_('Satuan update tidak sesuai dengan satuan utama bahan.');
    if (totalCost < 0) return fail_('Total biaya tidak boleh minus.');

    const qtyBase = convertToBaseQty_(qtyInput, unitInput);
    const stockBefore = toNumber_(target.stock_base_qty);
    const avgBefore = toNumber_(target.avg_cost_per_base_unit);

    let stockAfter = stockBefore;
    let avgAfter = avgBefore;
    let logType = 'IN';
    let logMode = mode;
    let costPerBaseUnit = 0;

    if (mode === 'ADD') {
      stockAfter = stockBefore + qtyBase;
      if (totalCost > 0 && qtyBase > 0 && stockAfter > 0) {
        costPerBaseUnit = totalCost / qtyBase;
        avgAfter = ((stockBefore * avgBefore) + totalCost) / stockAfter;
      }
    } else if (mode === 'INITIAL') {
      stockAfter = qtyBase;
      logType = 'INITIAL';
      logMode = 'OPENING_STOCK';
      if (totalCost > 0 && qtyBase > 0) {
        costPerBaseUnit = totalCost / qtyBase;
        avgAfter = costPerBaseUnit;
      }
    } else {
      stockAfter = qtyBase;
      logType = 'ADJUSTMENT';
      logMode = 'SET_TOTAL';
      costPerBaseUnit = 0;
    }

    stockAfter = roundNumber_(stockAfter, 4);
    avgAfter = roundNumber_(avgAfter, 6);

    updateFirstMatch_(SHEETS.MATERIALS.name, 'material_id', materialId, {
      stock_display_qty: roundNumber_(convertBaseToDisplayQty_(stockAfter, mainUnit), 4),
      stock_base_qty: stockAfter,
      avg_cost_per_base_unit: avgAfter,
      updated_at: now_(),
    });

    const stockLogId = generateId_('STL');
    appendObject_(SHEETS.STOCK_LOGS.name, {
      stock_log_id: stockLogId,
      material_id: materialId,
      material_name: target.material_name,
      type: logType,
      mode: logMode,
      qty_input: qtyInput,
      unit_input: unitInput,
      qty_base: roundNumber_(qtyBase, 4),
      stock_before_base: roundNumber_(stockBefore, 4),
      stock_after_base: stockAfter,
      total_cost: (mode === 'ADD' || mode === 'INITIAL') ? totalCost : 0,
      cost_per_base_unit: roundNumber_(costPerBaseUnit, 6),
      source: mode === 'ADD' ? 'ADMIN_RESTOCK' : (mode === 'INITIAL' ? 'OPENING_STOCK' : 'ADMIN_STOCK_CHECK'),
      note: note,
      created_by: session.username,
      created_at: now_(),
    });

    if (mode === 'ADD' && totalCost > 0) {
      appendObject_(SHEETS.EXPENSES.name, {
        expense_id: generateId_('EXP'),
        date_time: now_(),
        category: 'Belanja Bahan',
        amount: totalCost,
        source: 'AUTO_STOCK',
        description: 'Restock ' + target.material_name + ' ' + qtyInput + ' ' + unitInput,
        material_id: materialId,
        material_name: target.material_name,
        qty: qtyInput,
        unit: unitInput,
        stock_log_id: stockLogId,
        created_by: session.username,
        created_at: now_(),
        updated_at: now_(),
      });
    }

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Stock',
      action: mode === 'ADD' ? 'RESTOCK_MATERIAL' : (mode === 'INITIAL' ? 'INPUT_OPENING_STOCK' : 'SET_MATERIAL_STOCK'),
      detail: mode === 'ADD'
        ? 'Admin restock ' + target.material_name + ' sebanyak ' + qtyInput + ' ' + unitInput + '.'
        : mode === 'INITIAL'
          ? 'Admin input stok awal ' + target.material_name + ' sebanyak ' + qtyInput + ' ' + unitInput + ' tanpa masuk Pengeluaran.'
          : 'Admin set stok fisik ' + target.material_name + ' menjadi ' + qtyInput + ' ' + unitInput + '.',
    });

    safeSyncMaterialsAfterChange_();

    return ok_({
      message: mode === 'ADD' ? 'Stok bahan berhasil ditambahkan dan pengeluaran otomatis dicatat jika ada biaya.' : (mode === 'INITIAL' ? 'Stok awal berhasil disimpan tanpa masuk Pengeluaran.' : 'Stok fisik bahan berhasil disesuaikan.'),
      materials: getMaterialsForClient_(),
      stats: getMaterialStats_(),
    });
  } catch (err) {
    return fail_('Gagal update stok bahan: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function getMaterialsForClient_() {
  return getRowsAsObjects_(SHEETS.MATERIALS.name).map(function (m) {
    const mainUnit = normalizeUnit_(m.main_unit);
    const stockBase = toNumber_(m.stock_base_qty);
    const avgCost = toNumber_(m.avg_cost_per_base_unit);
    const minBase = toNumber_(m.min_stock_base_qty);
    const displayQty = convertBaseToDisplayQty_(stockBase, mainUnit);
    const minDisplayQty = convertBaseToDisplayQty_(minBase, mainUnit);
    const inventoryValue = stockBase * avgCost;
    const isEmpty = stockBase <= 0;
    const isLow = !isEmpty && minBase > 0 && stockBase <= minBase;

    return {
      material_id: safeString_(m.material_id),
      material_name: safeString_(m.material_name),
      main_unit: mainUnit,
      base_unit: safeString_(m.base_unit || getBaseUnit_(mainUnit)),
      stock_display_qty: roundNumber_(displayQty, 4),
      stock_base_qty: roundNumber_(stockBase, 4),
      avg_cost_per_base_unit: roundNumber_(avgCost, 6),
      avg_cost_label: 'Rp ' + formatRupiah_(avgCost) + ' / ' + getBaseUnit_(mainUnit),
      min_stock_base_qty: roundNumber_(minBase, 4),
      min_stock_display_qty: roundNumber_(minDisplayQty, 4),
      inventory_value: roundNumber_(inventoryValue, 2),
      status: safeString_(m.status || 'active'),
      stock_status: isEmpty ? 'Habis' : (isLow ? 'Menipis' : 'Aman'),
      allowed_units: getAllowedInputUnits_(mainUnit),
      created_at: safeString_(m.created_at || ''),
      updated_at: safeString_(m.updated_at || ''),
    };
  });
}

function getMaterialStats_() {
  const materials = getMaterialsForClient_();
  return {
    total: materials.length,
    active: materials.filter(function (m) { return String(m.status).toLowerCase() === 'active'; }).length,
    inactive: materials.filter(function (m) { return String(m.status).toLowerCase() !== 'active'; }).length,
    low: materials.filter(function (m) { return m.stock_status === 'Menipis'; }).length,
    empty: materials.filter(function (m) { return m.stock_status === 'Habis'; }).length,
    inventoryValue: roundNumber_(materials.reduce(function (sum, m) { return sum + toNumber_(m.inventory_value); }, 0), 2),
  };
}

function normalizeMaterialName_(name) {
  return String(name || '').trim().replace(/\s+/g, ' ');
}

function getMaterialUnitOptions_() {
  return ['kg', 'g', 'liter', 'ml', 'pcs', 'biji', 'buah', 'bungkus', 'botol', 'pack'];
}

function normalizeUnit_(unit) {
  unit = String(unit || '').trim().toLowerCase();
  if (unit === 'gr' || unit === 'gram') return 'g';
  if (unit === 'ltr' || unit === 'lt' || unit === 'l') return 'liter';
  if (unit === 'piece' || unit === 'pieces') return 'pcs';
  const allowed = getMaterialUnitOptions_();
  return allowed.indexOf(unit) !== -1 ? unit : '';
}

function getBaseUnit_(mainUnit) {
  mainUnit = normalizeUnit_(mainUnit);
  if (mainUnit === 'kg' || mainUnit === 'g') return 'g';
  if (mainUnit === 'liter' || mainUnit === 'ml') return 'ml';
  return mainUnit;
}

function getAllowedInputUnits_(mainUnit) {
  mainUnit = normalizeUnit_(mainUnit);
  if (mainUnit === 'kg' || mainUnit === 'g') return ['kg', 'g'];
  if (mainUnit === 'liter' || mainUnit === 'ml') return ['liter', 'ml'];
  return [mainUnit];
}

function isUnitAllowedForMain_(mainUnit, unit) {
  mainUnit = normalizeUnit_(mainUnit);
  unit = normalizeUnit_(unit);
  return getAllowedInputUnits_(mainUnit).indexOf(unit) !== -1;
}

function convertToBaseQty_(qty, unit) {
  qty = toNumber_(qty);
  unit = normalizeUnit_(unit);
  if (unit === 'kg') return qty * 1000;
  if (unit === 'liter') return qty * 1000;
  return qty;
}

function convertBaseToDisplayQty_(baseQty, mainUnit) {
  baseQty = toNumber_(baseQty);
  mainUnit = normalizeUnit_(mainUnit);
  if (mainUnit === 'kg') return baseQty / 1000;
  if (mainUnit === 'liter') return baseQty / 1000;
  return baseQty;
}

function roundNumber_(value, decimals) {
  const n = Number(value || 0);
  const d = Math.pow(10, Number(decimals || 0));
  return Math.round((n + Number.EPSILON) * d) / d;
}

function safeSyncMaterialsAfterChange_() {
  try {
    firebasePut_('/materials', getMaterialsForClient_());
    firebasePut_('/expenses', getRowsAsObjects_(SHEETS.EXPENSES.name));
    firebasePut_('/stockLogs', getRowsAsObjects_(SHEETS.STOCK_LOGS.name));
  } catch (firebaseErr) {
    console.error('Firebase sync materials gagal, tetapi perubahan stok tetap tersimpan.', firebaseErr);
  }
}


/*******************************************************
 * PRODUK + KATEGORI + RESEP/BOM - SPRINT 6
 *******************************************************/

function getProductsForAdmin(token) {
  try {
    requireAdminSession_(token);
    return ok_({
      products: getProductsForClient_(),
      categories: getCategoriesForClient_(),
      materials: getMaterialsForClient_().filter(function (m) { return String(m.status).toLowerCase() === 'active'; }),
      stats: getProductStats_(),
      stockModes: getProductStockModes_(),
      units: getMaterialUnitOptions_(),
    });
  } catch (err) {
    return fail_(err.message, err);
  }
}

function createCategoryByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    payload = payload || {};
    const categoryName = normalizeCategoryName_(payload.category_name);

    if (!categoryName) return fail_('Nama kategori wajib diisi.');
    if (categoryName.length < 2) return fail_('Nama kategori minimal 2 karakter.');
    if (categoryName.length > 50) return fail_('Nama kategori maksimal 50 karakter.');

    const categories = getRowsAsObjects_(SHEETS.CATEGORIES.name);
    const duplicate = categories.some(function (c) {
      return normalizeCategoryName_(c.category_name).toLowerCase() === categoryName.toLowerCase();
    });
    if (duplicate) return fail_('Kategori sudah ada. Pilih kategori yang tersedia agar tidak dobel.');

    appendObject_(SHEETS.CATEGORIES.name, {
      category_id: generateId_('CAT'),
      category_name: categoryName,
      status: 'active',
      created_at: now_(),
      updated_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Products',
      action: 'CREATE_CATEGORY',
      detail: 'Admin menambah kategori ' + categoryName + '.',
    });

    safeSyncProductsAfterChange_();

    return ok_({
      message: 'Kategori berhasil ditambahkan.',
      categories: getCategoriesForClient_(),
      products: getProductsForClient_(),
      stats: getProductStats_(),
    });
  } catch (err) {
    return fail_('Gagal menambah kategori: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function createProductByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    payload = payload || {};

    const productId = generateId_('PRD');
    const prepared = prepareProductPayload_(payload, null, productId);

    appendObject_(SHEETS.PRODUCTS.name, prepared.product);
    saveRecipesForProduct_(productId, prepared.recipeRows);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Products',
      action: 'CREATE_PRODUCT',
      detail: 'Admin menambah produk ' + prepared.product.product_name + '.',
    });

    safeSyncProductsAfterChange_();

    return ok_({
      message: 'Produk berhasil ditambahkan.',
      products: getProductsForClient_(),
      categories: getCategoriesForClient_(),
      stats: getProductStats_(),
    });
  } catch (err) {
    return fail_('Gagal menambah produk: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function updateProductByAdmin(token, productId, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    productId = String(productId || '').trim();
    payload = payload || {};

    if (!productId) return fail_('Product ID tidak valid.');

    const products = getRowsAsObjects_(SHEETS.PRODUCTS.name);
    const existing = products.find(function (p) { return String(p.product_id) === productId; });
    if (!existing) return fail_('Produk tidak ditemukan.');

    const prepared = prepareProductPayload_(payload, existing, productId);
    const patch = Object.assign({}, prepared.product);
    delete patch.product_id;
    delete patch.created_at;

    const updated = updateFirstMatch_(SHEETS.PRODUCTS.name, 'product_id', productId, patch);
    if (!updated) return fail_('Gagal memperbarui produk.');

    deleteRowsByMatch_(SHEETS.PRODUCT_RECIPES.name, 'product_id', productId);
    saveRecipesForProduct_(productId, prepared.recipeRows);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Products',
      action: 'UPDATE_PRODUCT',
      detail: 'Admin memperbarui produk ' + prepared.product.product_name + '.',
    });

    safeSyncProductsAfterChange_();

    return ok_({
      message: 'Produk berhasil diperbarui.',
      products: getProductsForClient_(),
      categories: getCategoriesForClient_(),
      stats: getProductStats_(),
    });
  } catch (err) {
    return fail_('Gagal memperbarui produk: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function setProductStatusByAdmin(token, productId, status) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    productId = String(productId || '').trim();
    status = normalizeStatus_(status);

    if (!productId) return fail_('Product ID tidak valid.');
    if (!status) return fail_('Status produk tidak valid.');

    const products = getRowsAsObjects_(SHEETS.PRODUCTS.name);
    const target = products.find(function (p) { return String(p.product_id) === productId; });
    if (!target) return fail_('Produk tidak ditemukan.');

    updateFirstMatch_(SHEETS.PRODUCTS.name, 'product_id', productId, {
      status: status,
      updated_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Products',
      action: status === 'active' ? 'ACTIVATE_PRODUCT' : 'DEACTIVATE_PRODUCT',
      detail: 'Admin mengubah status produk ' + target.product_name + ' menjadi ' + status + '.',
    });

    safeSyncProductsAfterChange_();

    return ok_({
      message: status === 'active' ? 'Produk berhasil diaktifkan.' : 'Produk berhasil dinonaktifkan.',
      products: getProductsForClient_(),
      stats: getProductStats_(),
    });
  } catch (err) {
    return fail_('Gagal mengubah status produk: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function prepareProductPayload_(payload, existing, productId) {
  const productName = normalizeProductName_(payload.product_name);
  const categoryId = String(payload.category_id || '').trim();
  const price = toNumber_(payload.price);
  const stockMode = normalizeStockMode_(payload.stock_mode || 'UNLIMITED');
  const stockQty = toNumber_(payload.stock_qty || 0);
  const minStock = toNumber_(payload.min_stock || 0);
  const status = normalizeStatus_(payload.status || (existing ? existing.status : 'active'));
  const recipes = Array.isArray(payload.recipes) ? payload.recipes : [];

  if (!productName) throw new Error('Nama produk wajib diisi.');
  if (productName.length < 2) throw new Error('Nama produk minimal 2 karakter.');
  if (productName.length > 80) throw new Error('Nama produk maksimal 80 karakter.');
  if (!categoryId) throw new Error('Kategori produk wajib dipilih.');
  if (price <= 0) throw new Error('Harga produk harus lebih dari 0.');
  if (!stockMode) throw new Error('Mode stok produk tidak valid.');
  if (!status) throw new Error('Status produk tidak valid.');
  if (stockQty < 0) throw new Error('Stok produk tidak boleh minus.');
  if (minStock < 0) throw new Error('Minimum stok tidak boleh minus.');

  const categories = getCategoriesForClient_();
  const category = categories.find(function (c) { return String(c.category_id) === categoryId; });
  if (!category) throw new Error('Kategori tidak ditemukan.');
  if (String(category.status).toLowerCase() !== 'active') throw new Error('Kategori nonaktif tidak bisa dipakai.');

  const duplicate = getRowsAsObjects_(SHEETS.PRODUCTS.name).some(function (p) {
    const sameName = normalizeProductName_(p.product_name).toLowerCase() === productName.toLowerCase();
    const sameCategory = String(p.category_id) === categoryId;
    const differentProduct = String(p.product_id) !== String(productId);
    return sameName && sameCategory && differentProduct;
  });
  if (duplicate) throw new Error('Nama produk sudah ada di kategori yang sama.');

  let photoFileId = existing ? safeString_(existing.photo_file_id) : '';
  let photoUrl = existing ? safeString_(existing.photo_url) : '';

  if (payload.remove_photo === true) {
    photoFileId = '';
    photoUrl = '';
  }

  if (payload.photo_data_url) {
    const photo = saveProductPhotoToDrive_(payload.photo_data_url, payload.photo_file_name || productName);
    photoFileId = photo.fileId;
    photoUrl = photo.url;
  }

  let hpp = 0;
  let availableQty = '';
  let finalStockQty = '';
  let recipeRows = [];

  if (stockMode === 'UNLIMITED') {
    hpp = 0;
    availableQty = 'UNLIMITED';
    finalStockQty = '';
  }

  if (stockMode === 'TRACKING') {
    finalStockQty = roundNumber_(stockQty, 4);
    availableQty = finalStockQty;
    hpp = 0;
  }

  if (stockMode === 'RECIPE') {
    if (recipes.length < 1) throw new Error('Produk mode Resep/BOM wajib memiliki minimal 1 bahan.');
    const recipePrepared = prepareRecipeRows_(productId, recipes);
    recipeRows = recipePrepared.rows;
    hpp = recipePrepared.hpp;
    availableQty = recipePrepared.availableQty;
    finalStockQty = '';
  }

  const profit = price - hpp;
  const margin = price > 0 ? (profit / price) * 100 : 0;
  const createdAt = existing ? safeString_(existing.created_at || now_()) : now_();

  return {
    product: {
      product_id: productId,
      product_name: productName,
      category_id: category.category_id,
      category_name: category.category_name,
      price: roundNumber_(price, 2),
      hpp: roundNumber_(hpp, 2),
      profit_per_item: roundNumber_(profit, 2),
      margin_percent: roundNumber_(margin, 2),
      stock_mode: stockMode,
      stock_qty: finalStockQty,
      available_qty: availableQty,
      min_stock: stockMode === 'TRACKING' ? roundNumber_(minStock, 4) : '',
      photo_file_id: photoFileId,
      photo_url: photoUrl,
      status: status,
      created_at: createdAt,
      updated_at: now_(),
    },
    recipeRows: recipeRows,
  };
}

function prepareRecipeRows_(productId, recipes) {
  const materials = getMaterialsForClient_();
  const rows = [];
  let hpp = 0;
  let availableQty = null;
  const used = {};

  recipes.forEach(function (r, index) {
    r = r || {};
    const materialId = String(r.material_id || '').trim();
    const qtyUsed = toNumber_(r.qty_used);
    const unitUsed = normalizeUnit_(r.unit_used || '');

    if (!materialId) throw new Error('Bahan resep baris ' + (index + 1) + ' wajib dipilih.');
    if (qtyUsed <= 0) throw new Error('Qty bahan resep baris ' + (index + 1) + ' harus lebih dari 0.');
    if (used[materialId]) throw new Error('Bahan resep tidak boleh dobel dalam satu produk.');
    used[materialId] = true;

    const material = materials.find(function (m) { return String(m.material_id) === materialId; });
    if (!material) throw new Error('Bahan resep baris ' + (index + 1) + ' tidak ditemukan.');
    if (String(material.status).toLowerCase() !== 'active') throw new Error('Bahan ' + material.material_name + ' sedang nonaktif.');
    if (!isUnitAllowedForMain_(material.main_unit, unitUsed)) {
      throw new Error('Satuan resep untuk ' + material.material_name + ' tidak sesuai.');
    }

    const qtyBase = convertToBaseQty_(qtyUsed, unitUsed);
    const costPerUnit = toNumber_(material.avg_cost_per_base_unit);
    const totalCost = qtyBase * costPerUnit;
    hpp += totalCost;

    const possiblePortion = qtyBase > 0 ? Math.floor(toNumber_(material.stock_base_qty) / qtyBase) : 0;
    availableQty = availableQty === null ? possiblePortion : Math.min(availableQty, possiblePortion);

    rows.push({
      recipe_id: generateId_('RCP'),
      product_id: productId,
      material_id: material.material_id,
      material_name: material.material_name,
      qty_used: roundNumber_(qtyUsed, 4),
      unit_used: unitUsed,
      qty_used_base: roundNumber_(qtyBase, 4),
      cost_per_unit: roundNumber_(costPerUnit, 6),
      total_cost: roundNumber_(totalCost, 2),
      created_at: now_(),
      updated_at: now_(),
    });
  });

  return {
    rows: rows,
    hpp: roundNumber_(hpp, 2),
    availableQty: availableQty === null ? 0 : availableQty,
  };
}

function saveRecipesForProduct_(productId, recipeRows) {
  recipeRows = recipeRows || [];
  recipeRows.forEach(function (row) {
    row.product_id = productId;
    appendObject_(SHEETS.PRODUCT_RECIPES.name, row);
  });
}

function getProductsForClient_(excludeOrderId) {
  const products = getRowsAsObjects_(SHEETS.PRODUCTS.name);
  const recipes = getRowsAsObjects_(SHEETS.PRODUCT_RECIPES.name);
  const materials = getMaterialsForClient_();
  const reserved = getReservedStockMaps_(excludeOrderId);

  return products.map(function (p) {
    const stockMode = normalizeStockMode_(p.stock_mode || 'UNLIMITED') || 'UNLIMITED';
    let recipeRows = recipes.filter(function (r) { return String(r.product_id) === String(p.product_id); });
    let hpp = toNumber_(p.hpp);
    let availableQty = p.available_qty;

    if (stockMode === 'RECIPE') {
      hpp = 0;
      let minPortion = null;
      recipeRows = recipeRows.map(function (r) {
        const material = materials.find(function (m) { return String(m.material_id) === String(r.material_id); });
        const qtyBase = toNumber_(r.qty_used_base);
        const costPerUnit = material ? toNumber_(material.avg_cost_per_base_unit) : toNumber_(r.cost_per_unit);
        const totalCost = qtyBase * costPerUnit;
        hpp += totalCost;
        const reservedBase = reserved.materials[String(r.material_id)] || 0;
        const availableBase = Math.max(0, toNumber_(material ? material.stock_base_qty : 0) - reservedBase);
        const possible = material && qtyBase > 0 ? Math.floor(availableBase / qtyBase) : 0;
        minPortion = minPortion === null ? possible : Math.min(minPortion, possible);
        return Object.assign({}, r, {
          cost_per_unit: roundNumber_(costPerUnit, 6),
          total_cost: roundNumber_(totalCost, 2),
          material_stock_base_qty: material ? material.stock_base_qty : 0,
          material_main_unit: material ? material.main_unit : '',
          allowed_units: material ? material.allowed_units : [],
        });
      });
      availableQty = minPortion === null ? 0 : minPortion;
    }

    if (stockMode === 'TRACKING') availableQty = Math.max(0, toNumber_(p.stock_qty) - (reserved.products[String(p.product_id)] || 0));
    if (stockMode === 'UNLIMITED') availableQty = 'UNLIMITED';

    const price = toNumber_(p.price);
    const profit = price - hpp;
    const margin = price > 0 ? (profit / price) * 100 : 0;
    const isActive = String(p.status || 'active').toLowerCase() === 'active';
    const isEmpty = stockMode !== 'UNLIMITED' && toNumber_(availableQty) <= 0;
    const isLow = stockMode === 'TRACKING' && toNumber_(p.min_stock) > 0 && toNumber_(availableQty) <= toNumber_(p.min_stock) && !isEmpty;

    return {
      product_id: safeString_(p.product_id),
      product_name: safeString_(p.product_name),
      category_id: safeString_(p.category_id),
      category_name: safeString_(p.category_name),
      price: roundNumber_(price, 2),
      hpp: roundNumber_(hpp, 2),
      profit_per_item: roundNumber_(profit, 2),
      margin_percent: roundNumber_(margin, 2),
      stock_mode: stockMode,
      stock_mode_label: getStockModeLabel_(stockMode),
      stock_qty: p.stock_qty === '' ? '' : roundNumber_(toNumber_(p.stock_qty), 4),
      available_qty: availableQty,
      available_label: getAvailableProductLabel_(stockMode, availableQty),
      min_stock: p.min_stock === '' ? '' : roundNumber_(toNumber_(p.min_stock), 4),
      photo_file_id: safeString_(p.photo_file_id),
      photo_url: safeString_(p.photo_url),
      status: safeString_(p.status || 'active'),
      product_status: !isActive ? 'Nonaktif' : (isEmpty ? 'Habis' : (isLow ? 'Stok Menipis' : 'Tersedia')),
      recipes: recipeRows,
      created_at: safeString_(p.created_at || ''),
      updated_at: safeString_(p.updated_at || ''),
    };
  });
}

function getProductStats_() {
  const products = getProductsForClient_();
  return {
    total: products.length,
    active: products.filter(function (p) { return String(p.status).toLowerCase() === 'active'; }).length,
    inactive: products.filter(function (p) { return String(p.status).toLowerCase() !== 'active'; }).length,
    recipe: products.filter(function (p) { return p.stock_mode === 'RECIPE'; }).length,
    tracking: products.filter(function (p) { return p.stock_mode === 'TRACKING'; }).length,
    unlimited: products.filter(function (p) { return p.stock_mode === 'UNLIMITED'; }).length,
    empty: products.filter(function (p) { return p.product_status === 'Habis'; }).length,
  };
}

function getCategoriesForClient_() {
  return getRowsAsObjects_(SHEETS.CATEGORIES.name).map(function (c) {
    return {
      category_id: safeString_(c.category_id),
      category_name: safeString_(c.category_name),
      status: safeString_(c.status || 'active'),
      created_at: safeString_(c.created_at || ''),
      updated_at: safeString_(c.updated_at || ''),
    };
  });
}

function normalizeProductName_(name) {
  return String(name || '').trim().replace(/\s+/g, ' ');
}

function normalizeCategoryName_(name) {
  return String(name || '').trim().replace(/\s+/g, ' ');
}

function normalizeStockMode_(mode) {
  mode = String(mode || '').trim().toUpperCase();
  if (mode === 'UNLIMITED' || mode === 'TRACKING' || mode === 'RECIPE') return mode;
  if (mode === 'BOM' || mode === 'RESEP') return 'RECIPE';
  return '';
}


/*******************************************************
 * HALAMAN KASIR + KERANJANG + PEMBAYARAN - SPRINT 7
 *******************************************************/

function getCashierData(token) {
  try {
    const session = requireCashierSession_(token);
    const shift = getActiveShiftForUser_(session.user_id);
    if (!shift) return fail_('Shift kasir belum dibuka. Silakan input uang awal laci terlebih dahulu.');

    const products = getProductsForClient_().filter(function (p) {
      return String(p.status || 'active').toLowerCase() === 'active';
    });

    const categories = getCategoriesForClient_().filter(function (c) {
      return String(c.status || 'active').toLowerCase() === 'active';
    });

    return ok_({
      products: products,
      categories: categories,
      activeShift: cleanShiftForClient_(shift),
    });
  } catch (err) {
    return fail_('Gagal memuat data kasir: ' + err.message, err);
  }
}

function checkoutPaidOrder(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireCashierSession_(token);
    const shift = getActiveShiftForUser_(session.user_id);
    if (!shift) return fail_('Shift kasir belum dibuka. Silakan input uang awal laci terlebih dahulu.');

    payload = payload || {};
    const prepared = prepareCartForCheckout_(payload.items || []);
    if (!prepared.items.length) return fail_('Keranjang masih kosong.');

    const discount = calculateDiscount_(prepared.subtotal, payload.discount_type, payload.discount_value);
    const grandTotal = Math.max(0, roundNumber_(prepared.subtotal - discount.amount, 2));
    const paymentMethod = normalizePaymentMethod_(payload.payment_method || 'Cash');
    let paidAmount = toNumber_(payload.paid_amount);
    let changeAmount = 0;

    if (paymentMethod === 'Cash') {
      if (paidAmount < grandTotal) return fail_('Jumlah bayar cash tidak boleh kurang dari total akhir.');
      changeAmount = paidAmount - grandTotal;
    } else {
      paidAmount = grandTotal;
      changeAmount = 0;
    }

    const now = now_();
    const transactionId = generateId_('TRX');
    const invoiceNo = generateInvoiceNo_();
    const orderId = generateId_('ORD');
    const orderNo = generateOrderNo_();

    const customerName = safeString_(payload.customer_name || 'Pelanggan Umum');
    const tableName = safeString_(payload.table_name || '');
    const orderNote = safeString_(payload.order_note || '');

    appendObject_(SHEETS.TRANSACTIONS.name, {
      transaction_id: transactionId,
      invoice_no: invoiceNo,
      shift_id: shift.shift_id,
      date_time: now,
      cashier_id: session.user_id,
      cashier_name: session.username,
      customer_name: customerName,
      table_name: tableName,
      order_note: orderNote,
      subtotal: prepared.subtotal,
      discount_type: discount.type,
      discount_value: discount.value,
      discount_amount: discount.amount,
      grand_total: grandTotal,
      payment_method: paymentMethod,
      paid_amount: paidAmount,
      change_amount: roundNumber_(changeAmount, 2),
      payment_status: 'PAID',
      kitchen_status: 'NEW',
      created_at: now,
      updated_at: now,
    });

    prepared.items.forEach(function (item) {
      appendObject_(SHEETS.TRANSACTION_ITEMS.name, {
        item_id: generateId_('TRXI'),
        transaction_id: transactionId,
        invoice_no: invoiceNo,
        product_id: item.product_id,
        product_name: item.product_name,
        qty: item.qty,
        unit_price: item.unit_price,
        hpp_per_item: item.hpp_per_item,
        subtotal: item.subtotal,
        item_note: item.item_note,
        created_at: now,
      });
    });

    appendObject_(SHEETS.PAYMENTS.name, {
      payment_id: generateId_('PAY'),
      transaction_id: transactionId,
      invoice_no: invoiceNo,
      payment_method: paymentMethod,
      amount: grandTotal,
      paid_amount: paidAmount,
      change_amount: roundNumber_(changeAmount, 2),
      status: 'PAID',
      created_at: now,
    });

    appendObject_(SHEETS.ORDERS.name, {
      order_id: orderId,
      order_no: orderNo,
      shift_id: shift.shift_id,
      created_at: now,
      updated_at: now,
      cashier_id: session.user_id,
      cashier_name: session.username,
      customer_name: customerName,
      table_name: tableName,
      order_note: orderNote,
      subtotal: prepared.subtotal,
      discount_type: discount.type,
      discount_value: discount.value,
      discount_amount: discount.amount,
      grand_total: grandTotal,
      payment_status: 'PAID',
      kitchen_status: 'NEW',
      source: 'DIRECT_PAID',
    });

    saveOrderItems_(orderId, prepared.items, 'NEW', now);
    createKdsForOrder_(orderId, orderNo, customerName, tableName, prepared.items, now);
    consumeStockForPaidItems_(prepared.items, orderId, session);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Cashier',
      action: 'CHECKOUT_PAID',
      detail: 'Kasir memproses pembayaran ' + invoiceNo + ' sebesar ' + formatRupiah_(grandTotal) + '.',
    });

    safeSyncCashierAfterChange_();

    return ok_({
      message: 'Pembayaran berhasil. Invoice: ' + invoiceNo,
      invoice_no: invoiceNo,
      order_no: orderNo,
      grand_total: grandTotal,
      paid_amount: paidAmount,
      change_amount: roundNumber_(changeAmount, 2),
      products: getProductsForClient_().filter(function (p) { return String(p.status || 'active').toLowerCase() === 'active'; }),
    });
  } catch (err) {
    return fail_('Gagal memproses pembayaran: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function saveActiveOrder(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireCashierSession_(token);
    const shift = getActiveShiftForUser_(session.user_id);
    if (!shift) return fail_('Shift kasir belum dibuka. Silakan input uang awal laci terlebih dahulu.');

    payload = payload || {};
    const prepared = prepareCartForCheckout_(payload.items || []);
    if (!prepared.items.length) return fail_('Keranjang masih kosong.');

    const discount = calculateDiscount_(prepared.subtotal, payload.discount_type, payload.discount_value);
    const grandTotal = Math.max(0, roundNumber_(prepared.subtotal - discount.amount, 2));
    const now = now_();
    const orderId = generateId_('ORD');
    const orderNo = generateOrderNo_();
    const customerName = safeString_(payload.customer_name || 'Pelanggan Umum');
    const tableName = safeString_(payload.table_name || '');
    const orderNote = safeString_(payload.order_note || '');

    appendObject_(SHEETS.ORDERS.name, {
      order_id: orderId,
      order_no: orderNo,
      shift_id: shift.shift_id,
      created_at: now,
      updated_at: now,
      cashier_id: session.user_id,
      cashier_name: session.username,
      customer_name: customerName,
      table_name: tableName,
      order_note: orderNote,
      subtotal: prepared.subtotal,
      discount_type: discount.type,
      discount_value: discount.value,
      discount_amount: discount.amount,
      grand_total: grandTotal,
      payment_status: 'UNPAID',
      kitchen_status: 'NEW',
      source: 'SAVED_ORDER',
    });

    saveOrderItems_(orderId, prepared.items, 'NEW', now);
    createKdsForOrder_(orderId, orderNo, customerName, tableName, prepared.items, now);
    reserveStockForOrder_(orderId, prepared.items, now);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Cashier',
      action: 'SAVE_ORDER',
      detail: 'Kasir menyimpan pesanan aktif ' + orderNo + ' sebesar ' + formatRupiah_(grandTotal) + '.',
    });

    safeSyncCashierAfterChange_();

    return ok_({
      message: 'Pesanan berhasil disimpan. No order: ' + orderNo,
      order_no: orderNo,
      grand_total: grandTotal,
      products: getProductsForClient_().filter(function (p) { return String(p.status || 'active').toLowerCase() === 'active'; }),
    });
  } catch (err) {
    return fail_('Gagal menyimpan pesanan: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function requireCashierSession_(token) {
  const session = getValidSessionByToken_(token);
  if (!session) throw new Error('Sesi login tidak valid atau sudah kedaluwarsa. Silakan login ulang.');
  if (session.role !== ROLES.CASHIER) throw new Error('Akses ini hanya untuk role Kasir.');
  return session;
}

function prepareCartForCheckout_(items, excludeOrderId) {
  if (!Array.isArray(items)) throw new Error('Format keranjang tidak valid.');

  const products = getProductsForClient_(excludeOrderId).filter(function (p) {
    return String(p.status || 'active').toLowerCase() === 'active';
  });

  const grouped = {};
  items.forEach(function (raw) {
    raw = raw || {};
    const productId = safeString_(raw.product_id);
    const qty = Math.floor(toNumber_(raw.qty));
    const note = safeString_(raw.item_note || '');
    if (!productId) throw new Error('Ada produk keranjang tanpa ID.');
    if (qty < 1) throw new Error('Qty produk minimal 1.');
    if (note.length > 120) throw new Error('Catatan item maksimal 120 karakter.');

    if (!grouped[productId]) grouped[productId] = { product_id: productId, qty: 0, item_note: note };
    grouped[productId].qty += qty;
    if (note) grouped[productId].item_note = note;
  });

  const result = [];
  let subtotal = 0;
  let hppTotal = 0;

  Object.keys(grouped).forEach(function (productId) {
    const row = grouped[productId];
    const product = products.find(function (p) { return String(p.product_id) === productId; });
    if (!product) throw new Error('Produk tidak ditemukan atau sudah nonaktif.');

    const available = product.stock_mode === 'UNLIMITED' ? 999999999 : toNumber_(product.available_qty);
    if (product.stock_mode !== 'UNLIMITED' && row.qty > available) {
      throw new Error('Stok ' + product.product_name + ' tidak cukup. Tersedia: ' + available + '.');
    }

    const unitPrice = toNumber_(product.price);
    const hpp = toNumber_(product.hpp);
    const itemSubtotal = unitPrice * row.qty;
    subtotal += itemSubtotal;
    hppTotal += hpp * row.qty;

    result.push({
      product_id: product.product_id,
      product_name: product.product_name,
      category_id: product.category_id,
      category_name: product.category_name,
      stock_mode: product.stock_mode,
      qty: row.qty,
      unit_price: roundNumber_(unitPrice, 2),
      hpp_per_item: roundNumber_(hpp, 2),
      subtotal: roundNumber_(itemSubtotal, 2),
      item_note: row.item_note,
      recipes: product.recipes || [],
    });
  });

  return {
    items: result,
    subtotal: roundNumber_(subtotal, 2),
    hpp_total: roundNumber_(hppTotal, 2),
  };
}

function calculateDiscount_(subtotal, type, value) {
  subtotal = toNumber_(subtotal);
  type = String(type || 'NONE').toUpperCase();
  value = toNumber_(value);

  if (!type || type === 'NONE' || value <= 0) return { type: 'NONE', value: 0, amount: 0 };

  if (type === 'PERCENT') {
    if (value > 100) throw new Error('Diskon persen maksimal 100%.');
    return { type: 'PERCENT', value: roundNumber_(value, 2), amount: roundNumber_(subtotal * value / 100, 2) };
  }

  if (type === 'AMOUNT') {
    if (value > subtotal) throw new Error('Diskon rupiah tidak boleh lebih besar dari subtotal.');
    return { type: 'AMOUNT', value: roundNumber_(value, 2), amount: roundNumber_(value, 2) };
  }

  throw new Error('Jenis diskon tidak valid.');
}

function normalizePaymentMethod_(method) {
  method = String(method || '').trim().toLowerCase();
  if (method === 'cash' || method === 'tunai') return 'Cash';
  if (method === 'qris') return 'QRIS';
  if (method === 'transfer' || method === 'bank') return 'Transfer';
  throw new Error('Metode pembayaran tidak valid.');
}

function saveOrderItems_(orderId, items, kitchenStatus, now) {
  items.forEach(function (item) {
    appendObject_(SHEETS.ORDER_ITEMS.name, {
      order_item_id: generateId_('ORDI'),
      order_id: orderId,
      product_id: item.product_id,
      product_name: item.product_name,
      qty: item.qty,
      unit_price: item.unit_price,
      item_note: item.item_note,
      kitchen_status: kitchenStatus || 'NEW',
      created_at: now,
    });
  });
}

function createKdsForOrder_(orderId, orderNo, customerName, tableName, items, now) {
  const kdsId = generateId_('KDS');
  appendObject_(SHEETS.KDS.name, {
    kds_id: kdsId,
    order_id: orderId,
    order_no: orderNo,
    table_name: tableName,
    customer_name: customerName,
    kitchen_status: 'NEW',
    created_at: now,
    done_at: '',
  });

  items.forEach(function (item) {
    appendObject_(SHEETS.KDS_ITEMS.name, {
      kds_item_id: generateId_('KDSI'),
      kds_id: kdsId,
      product_id: item.product_id,
      product_name: item.product_name,
      qty: item.qty,
      recipe_summary: JSON.stringify(buildRecipeSummaryForKds_(item)),
      status: 'NEW',
      created_at: now,
    });
  });
}

function buildRecipeSummaryForKds_(item) {
  const recipes = item.recipes || [];
  return recipes.map(function (r) {
    return {
      material_id: safeString_(r.material_id),
      material_name: safeString_(r.material_name),
      qty_per_item: toNumber_(r.qty_used),
      unit: safeString_(r.unit_used),
      order_qty: toNumber_(item.qty),
      total_qty: roundNumber_(toNumber_(r.qty_used) * toNumber_(item.qty), 4),
    };
  });
}

function consumeStockForPaidItems_(items, sourceId, session) {
  items.forEach(function (item) {
    if (item.stock_mode === 'UNLIMITED') return;

    if (item.stock_mode === 'TRACKING') {
      const products = getRowsAsObjects_(SHEETS.PRODUCTS.name);
      const product = products.find(function (p) { return String(p.product_id) === String(item.product_id); });
      if (!product) throw new Error('Produk tracking tidak ditemukan saat potong stok.');
      const beforeQty = toNumber_(product.stock_qty);
      const afterQty = beforeQty - toNumber_(item.qty);
      if (afterQty < 0) throw new Error('Stok produk ' + item.product_name + ' tidak cukup saat potong final.');
      const stockLogTime = now_();
      updateFirstMatch_(SHEETS.PRODUCTS.name, 'product_id', item.product_id, {
        stock_qty: roundNumber_(afterQty, 4),
        available_qty: roundNumber_(afterQty, 4),
        updated_at: stockLogTime,
      });
      appendObject_(SHEETS.STOCK_LOGS.name, {
        stock_log_id: generateId_('STL'),
        material_id: '',
        material_name: item.product_name,
        type: 'OUT',
        mode: 'SALE_TRACKING_PRODUCT',
        qty_input: roundNumber_(item.qty, 4),
        unit_input: 'pcs',
        qty_base: roundNumber_(item.qty, 4),
        stock_before_base: roundNumber_(beforeQty, 4),
        stock_after_base: roundNumber_(afterQty, 4),
        total_cost: 0,
        cost_per_base_unit: item.hpp_per_item || 0,
        source: 'TRANSACTION',
        note: 'Pengurangan stok produk tracking dari order ' + sourceId,
        created_by: session.username,
        created_at: stockLogTime,
      });
      return;
    }

    if (item.stock_mode === 'RECIPE') {
      (item.recipes || []).forEach(function (r) {
        const materialId = safeString_(r.material_id);
        const qtyBase = toNumber_(r.qty_used_base) * toNumber_(item.qty);
        const materials = getRowsAsObjects_(SHEETS.MATERIALS.name);
        const material = materials.find(function (m) { return String(m.material_id) === materialId; });
        if (!material) throw new Error('Bahan ' + r.material_name + ' tidak ditemukan saat potong stok.');

        const beforeBase = toNumber_(material.stock_base_qty);
        const afterBase = beforeBase - qtyBase;
        if (afterBase < -0.0001) throw new Error('Stok bahan ' + material.material_name + ' tidak cukup saat potong final.');

        updateFirstMatch_(SHEETS.MATERIALS.name, 'material_id', materialId, {
          stock_display_qty: convertBaseToDisplayQty_(afterBase, material.main_unit),
          stock_base_qty: roundNumber_(afterBase, 4),
          updated_at: now_(),
        });

        appendObject_(SHEETS.STOCK_LOGS.name, {
          stock_log_id: generateId_('STL'),
          material_id: materialId,
          material_name: material.material_name,
          type: 'OUT',
          mode: 'SALE',
          qty_input: roundNumber_(qtyBase, 4),
          unit_input: getBaseUnit_(material.main_unit),
          qty_base: roundNumber_(qtyBase, 4),
          stock_before_base: roundNumber_(beforeBase, 4),
          stock_after_base: roundNumber_(afterBase, 4),
          total_cost: 0,
          cost_per_base_unit: material.avg_cost_per_base_unit,
          source: 'TRANSACTION',
          note: 'Pemakaian bahan untuk ' + item.product_name + ' dari order ' + sourceId,
          created_by: session.username,
          created_at: now_(),
        });
      });
    }
  });
}

function reserveStockForOrder_(orderId, items, now) {
  items.forEach(function (item) {
    if (item.stock_mode === 'UNLIMITED') return;

    if (item.stock_mode === 'TRACKING') {
      appendObject_(SHEETS.RESERVED_STOCK.name, {
        reserve_id: generateId_('RSV'),
        order_id: orderId,
        product_id: item.product_id,
        material_id: '',
        qty_reserved: item.qty,
        unit: 'pcs',
        status: 'RESERVED',
        created_at: now,
        updated_at: now,
      });
      return;
    }

    if (item.stock_mode === 'RECIPE') {
      (item.recipes || []).forEach(function (r) {
        appendObject_(SHEETS.RESERVED_STOCK.name, {
          reserve_id: generateId_('RSV'),
          order_id: orderId,
          product_id: item.product_id,
          material_id: r.material_id,
          qty_reserved: roundNumber_(toNumber_(r.qty_used_base) * toNumber_(item.qty), 4),
          unit: safeString_(r.material_main_unit ? getBaseUnit_(r.material_main_unit) : r.unit_used),
          status: 'RESERVED',
          created_at: now,
          updated_at: now,
        });
      });
    }
  });
}

function getReservedStockMaps_(excludeOrderId) {
  const exclude = safeString_(excludeOrderId || '');
  const rows = getRowsAsObjects_(SHEETS.RESERVED_STOCK.name).filter(function (r) {
    if (String(r.status || '').toUpperCase() !== 'RESERVED') return false;
    if (exclude && String(r.order_id) === String(exclude)) return false;
    return true;
  });
  const maps = { products: {}, materials: {} };
  rows.forEach(function (r) {
    const productId = safeString_(r.product_id);
    const materialId = safeString_(r.material_id);
    const qty = toNumber_(r.qty_reserved);
    if (materialId) maps.materials[materialId] = (maps.materials[materialId] || 0) + qty;
    else if (productId) maps.products[productId] = (maps.products[productId] || 0) + qty;
  });
  return maps;
}

function generateInvoiceNo_() {
  return 'TRX-' + Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyyMMdd-HHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
}

function generateOrderNo_() {
  return 'ORD-' + Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyyMMdd-HHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
}

function safeSyncCashierAfterChange_() {
  try {
    // firebasePut_ sudah otomatis menambahkan APP.ROOT_PATH (/pos).
    // Jadi path di sini HARUS relatif, bukan APP.ROOT_PATH + '/...'.
    firebasePut_('/products', getProductsForClient_());
    firebasePut_('/materials', getMaterialsForClient_());
    firebasePut_('/transactions', getRowsAsObjects_(SHEETS.TRANSACTIONS.name));
    firebasePut_('/transactionItems', getRowsAsObjects_(SHEETS.TRANSACTION_ITEMS.name));
    firebasePut_('/orders', getRowsAsObjects_(SHEETS.ORDERS.name));
    firebasePut_('/orderItems', getRowsAsObjects_(SHEETS.ORDER_ITEMS.name));
    firebasePut_('/kds', getRowsAsObjects_(SHEETS.KDS.name));
    firebasePut_('/kdsItems', getRowsAsObjects_(SHEETS.KDS_ITEMS.name));
    firebasePut_('/reservedStock', getRowsAsObjects_(SHEETS.RESERVED_STOCK.name));
  } catch (err) {
    // Firebase tidak boleh menggagalkan transaksi utama Spreadsheet.
  }
}



/*******************************************************
 * PESANAN AKTIF + KDS - SPRINT 8
 *******************************************************/

function getOrdersKdsData(token) {
  try {
    requireCashierSession_(token);
    return ok_({
      activeOrders: buildActiveOrdersForClient_(),
      kdsOrders: buildKdsOrdersForClient_(),
      products: getProductsForClient_().filter(function (p) { return String(p.status || 'active').toLowerCase() === 'active'; }),
      categories: getCategoriesForClient_().filter(function (c) { return String(c.status || 'active').toLowerCase() === 'active'; }),
    });
  } catch (err) {
    return fail_('Gagal memuat Pesanan Aktif/KDS: ' + err.message, err);
  }
}

function getOrdersKdsLite(token) {
  try {
    requireCashierSession_(token);
    return ok_({
      activeOrders: buildActiveOrdersForClient_(),
      kdsOrders: buildKdsOrdersForClient_(),
    });
  } catch (err) {
    return fail_('Gagal memuat update Pesanan Aktif/KDS: ' + err.message, err);
  }
}

function getActiveOrderForEdit(token, orderId) {
  try {
    requireCashierSession_(token);
    const order = findOrderById_(orderId);
    if (!order) return fail_('Pesanan tidak ditemukan.');
    if (String(order.payment_status || '').toUpperCase() !== 'UNPAID') return fail_('Pesanan sudah dibayar atau tidak bisa diedit.');

    const products = getProductsForClient_();
    const items = getOrderItemsByOrderId_(orderId).map(function (it) {
      const product = products.find(function (p) { return String(p.product_id) === String(it.product_id); });
      return {
        product_id: safeString_(it.product_id),
        product_name: safeString_(it.product_name),
        qty: toNumber_(it.qty),
        unit_price: toNumber_(it.unit_price),
        price: toNumber_(it.unit_price),
        item_note: safeString_(it.item_note),
        stock_mode: product ? product.stock_mode : '',
        available_qty: product ? product.available_qty : '',
      };
    });

    return ok_({
      order: cleanOrderForClient_(order, items),
      items: items,
      products: products.filter(function (p) { return String(p.status || 'active').toLowerCase() === 'active'; }),
      categories: getCategoriesForClient_().filter(function (c) { return String(c.status || 'active').toLowerCase() === 'active'; }),
    });
  } catch (err) {
    return fail_('Gagal membuka edit pesanan: ' + err.message, err);
  }
}

function updateActiveOrder(token, orderId, payload) {
  return updateActiveOrderInternal_(token, orderId, payload, false);
}

function updateAndPayActiveOrder(token, orderId, payload) {
  return updateActiveOrderInternal_(token, orderId, payload, true);
}

function updateActiveOrderInternal_(token, orderId, payload, payAfterUpdate) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireCashierSession_(token);
    const shift = getActiveShiftForUser_(session.user_id);
    if (!shift) return fail_('Shift kasir belum dibuka.');

    payload = payload || {};
    const order = findOrderById_(orderId);
    if (!order) return fail_('Pesanan tidak ditemukan.');
    if (String(order.payment_status || '').toUpperCase() !== 'UNPAID') return fail_('Pesanan sudah dibayar atau dibatalkan.');

    const prepared = prepareCartForCheckout_(payload.items || [], orderId);
    if (!prepared.items.length) return fail_('Keranjang masih kosong.');

    const discount = calculateDiscount_(prepared.subtotal, payload.discount_type, payload.discount_value);
    const grandTotal = Math.max(0, roundNumber_(prepared.subtotal - discount.amount, 2));
    const now = now_();
    const customerName = safeString_(payload.customer_name || order.customer_name || 'Pelanggan Umum');
    const tableName = safeString_(payload.table_name || payload.customer_name || order.table_name || '');
    const orderNote = safeString_(payload.order_note || order.order_note || '');

    updateFirstMatch_(SHEETS.ORDERS.name, 'order_id', orderId, {
      updated_at: now,
      customer_name: customerName,
      table_name: tableName,
      order_note: orderNote,
      subtotal: prepared.subtotal,
      discount_type: discount.type,
      discount_value: discount.value,
      discount_amount: discount.amount,
      grand_total: grandTotal,
      kitchen_status: 'NEW',
    });

    deleteRowsByMatch_(SHEETS.ORDER_ITEMS.name, 'order_id', orderId);
    saveOrderItems_(orderId, prepared.items, 'NEW', now);

    // Jangan hapus reserved stock lama agar riwayat audit tetap ada.
    // Saat pesanan diedit, reserve lama ditandai RELEASED lalu reserve baru dibuat.
    updateRowsByMatch_(SHEETS.RESERVED_STOCK.name, 'order_id', orderId, { status: 'RELEASED', updated_at: now });
    reserveStockForOrder_(orderId, prepared.items, now);

    deleteKdsByOrderId_(orderId);
    createKdsForOrder_(orderId, order.order_no, customerName, tableName, prepared.items, now);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'ActiveOrders',
      action: payAfterUpdate ? 'UPDATE_AND_PAY_ORDER' : 'UPDATE_ORDER',
      detail: 'Kasir memperbarui pesanan ' + order.order_no + '.',
    });

    if (payAfterUpdate) {
      lock.releaseLock();
      return payActiveOrder(token, orderId, payload);
    }

    safeSyncCashierAfterChange_();
    return ok_({
      message: 'Pesanan berhasil diperbarui: ' + order.order_no,
      activeOrders: buildActiveOrdersForClient_(),
      kdsOrders: buildKdsOrdersForClient_(),
      products: getProductsForClient_().filter(function (p) { return String(p.status || 'active').toLowerCase() === 'active'; }),
    });
  } catch (err) {
    return fail_('Gagal update pesanan: ' + err.message, err);
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function payActiveOrder(token, orderId, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireCashierSession_(token);
    const shift = getActiveShiftForUser_(session.user_id);
    if (!shift) return fail_('Shift kasir belum dibuka.');

    payload = payload || {};
    const order = findOrderById_(orderId);
    if (!order) return fail_('Pesanan tidak ditemukan.');
    if (String(order.payment_status || '').toUpperCase() !== 'UNPAID') return fail_('Pesanan sudah dibayar atau dibatalkan.');

    const orderItems = getOrderItemsByOrderId_(orderId).map(function (it) {
      return { product_id: it.product_id, qty: it.qty, item_note: it.item_note };
    });
    const prepared = prepareCartForCheckout_(orderItems, orderId);
    if (!prepared.items.length) return fail_('Item pesanan kosong.');

    const grandTotal = toNumber_(order.grand_total || prepared.subtotal);
    const paymentMethod = normalizePaymentMethod_(payload.payment_method || 'Cash');
    let paidAmount = toNumber_(payload.paid_amount);
    let changeAmount = 0;

    if (paymentMethod === 'Cash') {
      if (paidAmount < grandTotal) return fail_('Jumlah bayar cash tidak boleh kurang dari total akhir.');
      changeAmount = paidAmount - grandTotal;
    } else {
      paidAmount = grandTotal;
      changeAmount = 0;
    }

    const now = now_();
    const transactionId = generateId_('TRX');
    const invoiceNo = generateInvoiceNo_();

    appendObject_(SHEETS.TRANSACTIONS.name, {
      transaction_id: transactionId,
      invoice_no: invoiceNo,
      shift_id: shift.shift_id,
      date_time: now,
      cashier_id: session.user_id,
      cashier_name: session.username,
      customer_name: safeString_(order.customer_name || 'Pelanggan Umum'),
      table_name: safeString_(order.table_name || ''),
      order_note: safeString_(order.order_note || ''),
      subtotal: toNumber_(order.subtotal || prepared.subtotal),
      discount_type: safeString_(order.discount_type || 'NONE'),
      discount_value: toNumber_(order.discount_value),
      discount_amount: toNumber_(order.discount_amount),
      grand_total: grandTotal,
      payment_method: paymentMethod,
      paid_amount: paidAmount,
      change_amount: roundNumber_(changeAmount, 2),
      payment_status: 'PAID',
      kitchen_status: safeString_(order.kitchen_status || 'NEW'),
      created_at: now,
      updated_at: now,
    });

    prepared.items.forEach(function (item) {
      appendObject_(SHEETS.TRANSACTION_ITEMS.name, {
        item_id: generateId_('TRXI'),
        transaction_id: transactionId,
        invoice_no: invoiceNo,
        product_id: item.product_id,
        product_name: item.product_name,
        qty: item.qty,
        unit_price: item.unit_price,
        hpp_per_item: item.hpp_per_item,
        subtotal: item.subtotal,
        item_note: item.item_note,
        created_at: now,
      });
    });

    appendObject_(SHEETS.PAYMENTS.name, {
      payment_id: generateId_('PAY'),
      transaction_id: transactionId,
      invoice_no: invoiceNo,
      payment_method: paymentMethod,
      amount: grandTotal,
      paid_amount: paidAmount,
      change_amount: roundNumber_(changeAmount, 2),
      status: 'PAID',
      created_at: now,
    });

    consumeStockForPaidItems_(prepared.items, orderId, session);
    updateRowsByMatch_(SHEETS.RESERVED_STOCK.name, 'order_id', orderId, { status: 'CONSUMED', updated_at: now });
    updateFirstMatch_(SHEETS.ORDERS.name, 'order_id', orderId, { payment_status: 'PAID', updated_at: now });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'ActiveOrders',
      action: 'PAY_ACTIVE_ORDER',
      detail: 'Kasir membayar pesanan aktif ' + order.order_no + ' menjadi invoice ' + invoiceNo + '.',
    });

    safeSyncCashierAfterChange_();

    return ok_({
      message: 'Pesanan aktif berhasil dibayar. Invoice: ' + invoiceNo,
      invoice_no: invoiceNo,
      change_amount: roundNumber_(changeAmount, 2),
      activeOrders: buildActiveOrdersForClient_(),
      kdsOrders: buildKdsOrdersForClient_(),
      products: getProductsForClient_().filter(function (p) { return String(p.status || 'active').toLowerCase() === 'active'; }),
    });
  } catch (err) {
    return fail_('Gagal membayar pesanan aktif: ' + err.message, err);
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}


function cancelActiveOrder(token, orderId, reason) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireCashierSession_(token);
    const order = findOrderById_(orderId);
    if (!order) return fail_('Pesanan tidak ditemukan.');
    if (String(order.payment_status || '').toUpperCase() !== 'UNPAID') {
      return fail_('Pesanan sudah dibayar atau tidak bisa dibatalkan.');
    }

    const now = now_();
    const note = safeString_(reason || 'Dibatalkan dari Pesanan Aktif');

    updateFirstMatch_(SHEETS.ORDERS.name, 'order_id', orderId, {
      payment_status: 'CANCELLED',
      kitchen_status: 'CANCELLED',
      order_note: safeString_(order.order_note || '') + (order.order_note ? ' | ' : '') + 'BATAL: ' + note,
      updated_at: now,
    });
    updateRowsByMatch_(SHEETS.ORDER_ITEMS.name, 'order_id', orderId, { kitchen_status: 'CANCELLED' });
    updateRowsByMatch_(SHEETS.RESERVED_STOCK.name, 'order_id', orderId, { status: 'RELEASED', updated_at: now });

    const kdsRows = getRowsAsObjects_(SHEETS.KDS.name).filter(function (k) {
      return String(k.order_id) === String(orderId) && String(k.kitchen_status || '').toUpperCase() !== 'CANCELLED';
    });
    kdsRows.forEach(function (kds) {
      updateFirstMatch_(SHEETS.KDS.name, 'kds_id', kds.kds_id, { kitchen_status: 'CANCELLED', done_at: now });
      updateRowsByMatch_(SHEETS.KDS_ITEMS.name, 'kds_id', kds.kds_id, { status: 'CANCELLED' });
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'ActiveOrders',
      action: 'CANCEL_ORDER',
      detail: 'Kasir membatalkan pesanan aktif ' + order.order_no + '. Alasan: ' + note,
    });

    safeSyncCashierAfterChange_();
    return ok_({
      message: 'Pesanan berhasil dibatalkan: ' + order.order_no,
      activeOrders: buildActiveOrdersForClient_(),
      kdsOrders: buildKdsOrdersForClient_(),
      products: getProductsForClient_().filter(function (p) { return String(p.status || 'active').toLowerCase() === 'active'; }),
    });
  } catch (err) {
    return fail_('Gagal membatalkan pesanan aktif: ' + err.message, err);
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function completeKdsOrder(token, kdsId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireCashierSession_(token);
    const now = now_();
    const kdsRows = getRowsAsObjects_(SHEETS.KDS.name);
    const kds = kdsRows.find(function (k) { return String(k.kds_id) === String(kdsId); });
    if (!kds) return fail_('Data KDS tidak ditemukan.');
    if (String(kds.kitchen_status || '').toUpperCase() === 'DONE') return fail_('Pesanan KDS sudah selesai.');

    updateFirstMatch_(SHEETS.KDS.name, 'kds_id', kdsId, { kitchen_status: 'DONE', done_at: now });
    updateRowsByMatch_(SHEETS.KDS_ITEMS.name, 'kds_id', kdsId, { status: 'DONE' });
    updateFirstMatch_(SHEETS.ORDERS.name, 'order_id', kds.order_id, { kitchen_status: 'DONE', updated_at: now });
    updateRowsByMatch_(SHEETS.ORDER_ITEMS.name, 'order_id', kds.order_id, { kitchen_status: 'DONE' });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'KDS',
      action: 'KDS_DONE',
      detail: 'Dapur menyelesaikan order ' + kds.order_no + '.',
    });

    safeSyncCashierAfterChange_();
    return ok_({
      message: 'Pesanan dapur selesai: ' + kds.order_no,
      activeOrders: buildActiveOrdersForClient_(),
      kdsOrders: buildKdsOrdersForClient_(),
    });
  } catch (err) {
    return fail_('Gagal menyelesaikan KDS: ' + err.message, err);
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function buildActiveOrdersForClient_() {
  const orders = getRowsAsObjects_(SHEETS.ORDERS.name).filter(function (o) {
    return String(o.payment_status || '').toUpperCase() === 'UNPAID' && String(o.kitchen_status || '').toUpperCase() !== 'CANCELLED';
  });
  const orderItems = getRowsAsObjects_(SHEETS.ORDER_ITEMS.name);
  const kdsRows = getRowsAsObjects_(SHEETS.KDS.name);

  return orders.map(function (order) {
    const items = orderItems.filter(function (i) { return String(i.order_id) === String(order.order_id); });
    const kds = kdsRows.find(function (k) { return String(k.order_id) === String(order.order_id) && String(k.kitchen_status || '').toUpperCase() !== 'CANCELLED'; });
    return cleanOrderForClient_(order, items, kds);
  }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
}

function buildKdsOrdersForClient_() {
  const kdsRows = getRowsAsObjects_(SHEETS.KDS.name).filter(function (k) {
    const st = String(k.kitchen_status || '').toUpperCase();
    return st !== 'DONE' && st !== 'CANCELLED';
  });
  const kdsItems = getRowsAsObjects_(SHEETS.KDS_ITEMS.name);
  const orders = getRowsAsObjects_(SHEETS.ORDERS.name);

  return kdsRows.map(function (kds) {
    const order = orders.find(function (o) { return String(o.order_id) === String(kds.order_id); }) || {};
    const items = kdsItems.filter(function (i) { return String(i.kds_id) === String(kds.kds_id); }).map(function (i) {
      return {
        kds_item_id: safeString_(i.kds_item_id),
        product_id: safeString_(i.product_id),
        product_name: safeString_(i.product_name),
        qty: toNumber_(i.qty),
        recipe_summary: parseRecipeSummary_(i.recipe_summary),
        status: safeString_(i.status || 'NEW'),
      };
    });

    return {
      kds_id: safeString_(kds.kds_id),
      order_id: safeString_(kds.order_id),
      order_no: safeString_(kds.order_no),
      table_name: safeString_(kds.table_name),
      customer_name: safeString_(kds.customer_name || order.customer_name || 'Pelanggan Umum'),
      order_note: safeString_(order.order_note || ''),
      kitchen_status: safeString_(kds.kitchen_status || 'NEW'),
      payment_status: safeString_(order.payment_status || ''),
      grand_total: toNumber_(order.grand_total),
      created_at: safeString_(kds.created_at || ''),
      items: items,
      total_items: items.reduce(function (sum, it) { return sum + toNumber_(it.qty); }, 0),
    };
  }).sort(function (a, b) { return String(a.created_at).localeCompare(String(b.created_at)); });
}

function cleanOrderForClient_(order, items, kds) {
  items = items || [];
  return {
    order_id: safeString_(order.order_id),
    order_no: safeString_(order.order_no),
    shift_id: safeString_(order.shift_id),
    created_at: safeString_(order.created_at),
    updated_at: safeString_(order.updated_at),
    cashier_id: safeString_(order.cashier_id),
    cashier_name: safeString_(order.cashier_name),
    customer_name: safeString_(order.customer_name || 'Pelanggan Umum'),
    table_name: safeString_(order.table_name),
    order_note: safeString_(order.order_note),
    subtotal: toNumber_(order.subtotal),
    discount_type: safeString_(order.discount_type || 'NONE'),
    discount_value: toNumber_(order.discount_value),
    discount_amount: toNumber_(order.discount_amount),
    grand_total: toNumber_(order.grand_total),
    payment_status: safeString_(order.payment_status || 'UNPAID'),
    kitchen_status: safeString_(order.kitchen_status || 'NEW'),
    source: safeString_(order.source || ''),
    kds_id: kds ? safeString_(kds.kds_id) : '',
    items: items.map(function (i) {
      return {
        order_item_id: safeString_(i.order_item_id),
        product_id: safeString_(i.product_id),
        product_name: safeString_(i.product_name),
        qty: toNumber_(i.qty),
        unit_price: toNumber_(i.unit_price),
        subtotal: roundNumber_(toNumber_(i.qty) * toNumber_(i.unit_price), 2),
        item_note: safeString_(i.item_note),
        kitchen_status: safeString_(i.kitchen_status || ''),
      };
    }),
    total_items: items.reduce(function (sum, i) { return sum + toNumber_(i.qty); }, 0),
  };
}

function findOrderById_(orderId) {
  return getRowsAsObjects_(SHEETS.ORDERS.name).find(function (o) { return String(o.order_id) === String(orderId); });
}

function getOrderItemsByOrderId_(orderId) {
  return getRowsAsObjects_(SHEETS.ORDER_ITEMS.name).filter(function (i) { return String(i.order_id) === String(orderId); });
}

function parseRecipeSummary_(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function deleteKdsByOrderId_(orderId) {
  const kdsRows = getRowsAsObjects_(SHEETS.KDS.name).filter(function (k) { return String(k.order_id) === String(orderId); });
  kdsRows.forEach(function (k) {
    deleteRowsByMatch_(SHEETS.KDS_ITEMS.name, 'kds_id', k.kds_id);
  });
  deleteRowsByMatch_(SHEETS.KDS.name, 'order_id', orderId);
}

function getProductStockModes_() {
  return [
    { value: 'UNLIMITED', label: 'Unlimited' },
    { value: 'TRACKING', label: 'Tracking Stock' },
    { value: 'RECIPE', label: 'Resep/BOM' },
  ];
}

function getStockModeLabel_(mode) {
  mode = normalizeStockMode_(mode);
  if (mode === 'UNLIMITED') return 'Unlimited';
  if (mode === 'TRACKING') return 'Tracking Stock';
  if (mode === 'RECIPE') return 'Resep/BOM';
  return mode;
}

function getAvailableProductLabel_(stockMode, availableQty) {
  stockMode = normalizeStockMode_(stockMode);
  if (stockMode === 'UNLIMITED') return 'Tersedia';
  return formatQtyServer_(availableQty) + ' porsi';
}

function formatQtyServer_(value) {
  const n = Number(value || 0);
  return n.toLocaleString('id-ID', { maximumFractionDigits: 3 });
}

function saveProductPhotoToDrive_(dataUrl, fileName) {
  dataUrl = String(dataUrl || '');
  fileName = String(fileName || 'produk').trim() || 'produk';

  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/i);
  if (!match) {
    throw new Error('Format foto produk tidak valid. Gunakan JPG, PNG, atau WEBP.');
  }

  let mimeType = match[1].toLowerCase();
  if (mimeType === 'image/jpg') mimeType = 'image/jpeg';

  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.indexOf(mimeType) === -1) {
    throw new Error('Format foto produk harus JPG, PNG, atau WEBP.');
  }

  const base64 = match[3];
  const bytes = Utilities.base64Decode(base64);
  const maxBytes = 2 * 1024 * 1024;
  if (bytes.length > maxBytes) {
    throw new Error('Ukuran foto produk maksimal 2MB.');
  }

  const ext = mimeType === 'image/png' ? '.png' : (mimeType === 'image/webp' ? '.webp' : '.jpg');
  const safeName = fileName.replace(/[^a-zA-Z0-9._ -]/g, '').replace(/\.[^.]+$/, '') || 'produk';
  const finalName = safeName + '-' + Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyyMMdd-HHmmss') + ext;
  const blob = Utilities.newBlob(bytes, mimeType, finalName);

  const folderId = ensureAssetsFolder_();
  const folder = DriveApp.getFolderById(folderId);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return {
    fileId: file.getId(),
    url: 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w600',
    driveUrl: file.getUrl(),
  };
}

function deleteRowsByMatch_(sheetName, key, value) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return 0;

  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });
  const keyIndex = headers.indexOf(key);
  if (keyIndex === -1) throw new Error('Header ' + key + ' tidak ditemukan di ' + sheetName);

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();
  let deleted = 0;
  for (let i = values.length - 1; i >= 0; i--) {
    if (String(values[i][keyIndex]) === String(value)) {
      sheet.deleteRow(i + 2);
      deleted++;
    }
  }
  return deleted;
}

function safeSyncProductsAfterChange_() {
  try {
    firebasePut_('/products', getProductsForClient_());
    firebasePut_('/categories', getCategoriesForClient_());
    firebasePut_('/recipes', getRowsAsObjects_(SHEETS.PRODUCT_RECIPES.name));
  } catch (firebaseErr) {
    console.error('Firebase sync products gagal, tetapi perubahan produk tetap tersimpan.', firebaseErr);
  }
}


function updateRowsByMatch_(sheetName, key, value, patch) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return 0;

  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });
  const keyIndex = headers.indexOf(key);
  if (keyIndex === -1) throw new Error('Header ' + key + ' tidak ditemukan di ' + sheetName);

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();
  let updated = 0;
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][keyIndex]) === String(value)) {
      Object.keys(patch).forEach(function (field) {
        const colIndex = headers.indexOf(field);
        if (colIndex !== -1) sheet.getRange(i + 2, colIndex + 1).setValue(patch[field]);
      });
      updated++;
    }
  }
  return updated;
}

/*******************************************************
 * FIREBASE SYNC
 *******************************************************/

function safeSyncInitialDataToFirebase_() {
  try {
    return syncInitialDataToFirebase();
  } catch (err) {
    return {
      success: false,
      message: 'Firebase belum tersinkron: ' + err.message,
    };
  }
}

function syncInitialDataToFirebase() {
  const data = {
    meta: {
      appName: APP.NAME,
      version: APP.VERSION,
      syncedAt: now_(),
    },
    settings: getSettingsObject_(),
    users: getPublicUsers_(),
    categories: getRowsAsObjects_(SHEETS.CATEGORIES.name),
    products: getProductsForClient_(),
    recipes: getRowsAsObjects_(SHEETS.PRODUCT_RECIPES.name),
    materials: getRowsAsObjects_(SHEETS.MATERIALS.name),
    allocationTargets: getActiveAllocationTargets_(),
    equityTransactions: getEquityTransactionsForClient_(),
    shifts: getRowsAsObjects_(SHEETS.SHIFTS.name),
    dashboard: getEmptyDashboard_(),
  };

  return firebasePut_('/', data);
}

function syncPublicUsersToFirebase_() {
  return firebasePut_('/users', getPublicUsers_());
}

function firebasePut_(path, payload) {
  const url = APP.FIREBASE_DB_URL + '/' + APP.ROOT_PATH + normalizePath_(path) + '.json';
  const response = UrlFetchApp.fetch(url, {
    method: 'put',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  const code = response.getResponseCode();
  const text = response.getContentText();

  if (code < 200 || code >= 300) {
    throw new Error('Firebase HTTP ' + code + ': ' + text);
  }

  return ok_({ message: 'Firebase sync OK.', path: path, httpCode: code });
}

function normalizePath_(path) {
  path = String(path || '/');
  if (path === '/') return '';
  return path.charAt(0) === '/' ? path : '/' + path;
}

/*******************************************************
 * SEED DATA
 *******************************************************/

function seedSettings_() {
  const defaultSettings = [
    ['app_name', APP.NAME, 'Nama aplikasi.'],
    ['app_version', APP.VERSION, 'Versi aplikasi.'],
    ['store_name', 'Nama Toko', 'Nama toko yang tampil di login, header, struk, dan laporan.'],
    ['store_address', 'Alamat toko belum diatur', 'Alamat toko.'],
    ['store_phone', '', 'Nomor HP/WhatsApp toko.'],
    ['social_media', '[]', 'JSON daftar sosial media toko.'],
    ['store_logo_file_id', '', 'ID file logo toko di Google Drive.'],
    ['store_logo_url', '', 'URL logo toko.'],
    ['receipt_footer', 'Terima kasih, semoga harimu menyenangkan!', 'Footer struk.'],
    ['theme_primary', THEME.primary, 'Warna utama.'],
    ['theme_accent', THEME.accent, 'Warna aksen.'],
    ['theme_soft', THEME.soft, 'Warna lembut.'],
    ['currency', 'IDR', 'Mata uang.'],
    ['timezone', APP.TIMEZONE, 'Zona waktu aplikasi.'],
    ['week_filter_mode', 'LAST_7_DAYS', 'Filter minggu memakai 7 hari terakhir.'],
    ['depreciation_mode', 'OPTIONAL_MONTHLY', 'Penyusutan opsional, dihitung bulanan.'],
    ['require_cashier_opening_shift', 'TRUE', 'Kasir wajib input uang awal laci sebelum transaksi.'],
    ['auto_restock_buffer_percent', '5', 'Buffer tambahan otomatis untuk target restock bahan dari HPP terpakai.'],
  ];

  defaultSettings.forEach(function (row) {
    upsertSetting_(row[0], row[1], row[2]);
  });
}

function seedDefaultUsers_() {
  const sheetName = SHEETS.USERS.name;
  const users = getRowsAsObjects_(sheetName);
  const existing = users.map(function (u) { return String(u.username).toLowerCase(); });

  if (existing.indexOf('admin') === -1) {
    appendObject_(sheetName, {
      user_id: generateId_('USR'),
      username: 'admin',
      password_hash: hashPassword_('admin123'),
      role: ROLES.ADMIN,
      status: 'active',
      last_login: '',
      created_at: now_(),
      updated_at: now_(),
    });
  }

  if (existing.indexOf('kasir') === -1) {
    appendObject_(sheetName, {
      user_id: generateId_('USR'),
      username: 'kasir',
      password_hash: hashPassword_('kasir123'),
      role: ROLES.CASHIER,
      status: 'active',
      last_login: '',
      created_at: now_(),
      updated_at: now_(),
    });
  }
}

function seedDefaultCategories_() {
  const sheetName = SHEETS.CATEGORIES.name;
  const rows = getRowsAsObjects_(sheetName);
  const existing = rows.map(function (r) { return String(r.category_name).toLowerCase(); });
  const defaults = ['Makanan', 'Minuman', 'Snack', 'Topping'];

  defaults.forEach(function (name) {
    if (existing.indexOf(name.toLowerCase()) === -1) {
      appendObject_(sheetName, {
        category_id: generateId_('CAT'),
        category_name: name,
        status: 'active',
        created_at: now_(),
        updated_at: now_(),
      });
    }
  });
}

function seedChartOfAccounts_() {
  const sheetName = SHEETS.CHART_OF_ACCOUNTS.name;
  const existing = getRowsAsObjects_(sheetName).map(function (r) { return String(r.account_code); });
  const accounts = [
    ['101', 'Kas Tunai', 'Aset', 'Debit'],
    ['102', 'Kas QRIS', 'Aset', 'Debit'],
    ['103', 'Bank', 'Aset', 'Debit'],
    ['120', 'Persediaan Bahan', 'Aset', 'Debit'],
    ['130', 'Sewa Dibayar di Muka', 'Aset', 'Debit'],
    ['150', 'Peralatan', 'Aset', 'Debit'],
    ['151', 'Akumulasi Penyusutan Peralatan', 'Aset', 'Kredit'],
    ['160', 'Aset Renovasi', 'Aset', 'Debit'],
    ['201', 'Utang Usaha', 'Kewajiban', 'Kredit'],
    ['301', 'Modal Pemilik', 'Ekuitas', 'Kredit'],
    ['302', 'Prive Pemilik', 'Ekuitas', 'Debit'],
    ['401', 'Penjualan', 'Pendapatan', 'Kredit'],
    ['501', 'HPP', 'Beban/HPP', 'Debit'],
    ['601', 'Beban Listrik', 'Beban', 'Debit'],
    ['602', 'Beban Sewa', 'Beban', 'Debit'],
    ['603', 'Beban Gaji', 'Beban', 'Debit'],
    ['604', 'Beban Internet', 'Beban', 'Debit'],
    ['605', 'Beban Penyusutan', 'Beban', 'Debit'],
  ];

  accounts.forEach(function (a) {
    if (existing.indexOf(a[0]) === -1) {
      appendObject_(sheetName, {
        account_id: generateId_('ACC'),
        account_code: a[0],
        account_name: a[1],
        account_type: a[2],
        normal_balance: a[3],
        is_system: 'TRUE',
        status: 'active',
      });
    }
  });
}

/*******************************************************
 * HELPERS SPREADSHEET
 *******************************************************/

function getSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheet_(name, headers) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  ensureHeaders_(sheet, headers);
  formatHeader_(sheet);
  return sheet;
}

function ensureHeaders_(sheet, requiredHeaders) {
  const lastColumn = Math.max(sheet.getLastColumn(), requiredHeaders.length, 1);
  let existingHeaders = [];

  if (sheet.getLastRow() >= 1 && sheet.getLastColumn() > 0) {
    existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
      .map(function (h) { return String(h || '').trim(); })
      .filter(function (h) { return h !== ''; });
  }

  if (existingHeaders.length === 0) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    return;
  }

  const headers = existingHeaders.slice();
  requiredHeaders.forEach(function (h) {
    if (headers.indexOf(h) === -1) headers.push(h);
  });

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
}

function formatHeader_(sheet) {
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) return;
  sheet.getRange(1, 1, 1, lastCol)
    .setFontWeight('bold')
    .setBackground('#EFD09E')
    .setFontColor('#272727');
  sheet.setFrozenRows(1);
}

function getRowsAsObjects_(sheetName) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(function (h) { return String(h || '').trim(); });

  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const obj = {};
    let hasValue = false;
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      const value = valueToClient_(values[r][c]);
      obj[key] = value;
      if (value !== '') hasValue = true;
    }
    if (hasValue) rows.push(obj);
  }
  return rows;
}

function appendObject_(sheetName, obj) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet) throw new Error('Sheet tidak ditemukan: ' + sheetName);

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });

  const row = headers.map(function (h) {
    return obj[h] === undefined || obj[h] === null ? '' : obj[h];
  });

  sheet.appendRow(row);
}

function updateFirstMatch_(sheetName, key, value, patch) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return false;

  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });

  const keyIndex = headers.indexOf(key);
  if (keyIndex === -1) throw new Error('Header ' + key + ' tidak ditemukan di ' + sheetName);

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][keyIndex]) === String(value)) {
      Object.keys(patch).forEach(function (field) {
        const colIndex = headers.indexOf(field);
        if (colIndex !== -1) {
          sheet.getRange(i + 2, colIndex + 1).setValue(patch[field]);
        }
      });
      return true;
    }
  }
  return false;
}

function upsertSetting_(key, value, description) {
  const sheetName = SHEETS.SETTINGS.name;
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  const rows = getRowsAsObjects_(sheetName);
  const exists = rows.some(function (r) { return String(r.key) === String(key); });

  if (exists) {
    updateFirstMatch_(sheetName, 'key', key, {
      value: value,
      description: description,
      updated_at: now_(),
    });
  } else {
    appendObject_(sheetName, {
      key: key,
      value: value,
      description: description,
      updated_at: now_(),
    });
  }
}

function getSettingsObject_() {
  const rows = getRowsAsObjects_(SHEETS.SETTINGS.name);
  const obj = {};
  rows.forEach(function (r) {
    if (r.key) obj[String(r.key)] = r.value;
  });
  return obj;
}

/*******************************************************
 * HELPERS DATA
 *******************************************************/

function getPublicUsers_() {
  return getRowsAsObjects_(SHEETS.USERS.name).map(function (u) {
    return publicUser_(u);
  });
}

function getEmptyDashboard_() {
  return {
    total_omzet: 0,
    total_pengeluaran: 0,
    laba_kotor: 0,
    arus_kas: 0,
    updated_at: now_(),
  };
}

function ensureAssetsFolder_() {
  const folders = DriveApp.getFoldersByName(APP.DRIVE_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next().getId();
  }
  return DriveApp.createFolder(APP.DRIVE_FOLDER_NAME).getId();
}

function writeActivityLog_(data) {
  try {
    appendObject_(SHEETS.ACTIVITY_LOGS.name, {
      activity_id: generateId_('LOG'),
      date_time: now_(),
      user_id: data.user_id || '',
      username: data.username || '',
      role: data.role || '',
      module: data.module || '',
      action: data.action || '',
      detail: data.detail || '',
    });
  } catch (err) {
    console.error('Gagal menulis ActivityLogs:', err);
  }
}

function publicApp_() {
  return {
    NAME: APP.NAME,
    VERSION: APP.VERSION,
    ROOT_PATH: APP.ROOT_PATH,
    TIMEZONE: APP.TIMEZONE,
  };
}

/*******************************************************
 * HELPERS GENERAL
 *******************************************************/

function ok_(data) {
  return clientSafe_({ success: true, data: data || {} });
}

function fail_(message, err) {
  if (err) console.error(err);
  return clientSafe_({
    success: false,
    message: message || 'Terjadi kesalahan.',
  });
}

function clientSafe_(obj) {
  return JSON.parse(JSON.stringify(obj, function (key, value) {
    if (value instanceof Date) return Utilities.formatDate(value, APP.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    if (value === undefined) return '';
    return value;
  }));
}

function valueToClient_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, APP.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
  if (value === null || value === undefined) return '';
  return value;
}

function now_() {
  return Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function addHours_(date, hours) {
  const d = new Date(date.getTime());
  d.setHours(d.getHours() + hours);
  return Utilities.formatDate(d, APP.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function parseDateTime_(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const str = String(value).replace(' ', 'T');
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

function generateId_(prefix) {
  const uuid = Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
  return prefix + '-' + uuid;
}

function hashPassword_(password) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(password));
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function toNumber_(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const cleaned = String(value).replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return isNaN(n) ? 0 : n;
}

function formatRupiah_(value) {
  return Math.round(Number(value || 0)).toLocaleString('id-ID', { maximumFractionDigits: 0 });
}

function roundCurrency_(value) {
  return Math.round(toNumber_(value));
}

function safeString_(value) {
  if (value === null || value === undefined) return '';
  return String(value);
}


/*******************************************************
 * DASHBOARD + PENGELUARAN - SPRINT 9
 *******************************************************/

function getAdminDashboardData(token, filters) {
  try {
    requireAdminSession_(token);
    filters = normalizeDashboardFilter_(filters || {});
    return ok_({
      dashboard: buildDashboardData_(filters),
      filters: filters,
    });
  } catch (err) {
    return fail_('Gagal memuat dashboard: ' + err.message, err);
  }
}

function getExpensesPageData(token, filters) {
  try {
    requireAdminSession_(token);
    filters = normalizeDashboardFilter_(filters || {});
    const data = buildExpensesData_(filters);
    data.materials = getMaterialsForClient_().filter(function (m) { return String(m.status || 'active').toLowerCase() === 'active'; });
    data.categories = getExpenseCategoryOptions_();
    data.units = getMaterialUnitOptions_();
    return ok_(data);
  } catch (err) {
    return fail_('Gagal memuat pengeluaran: ' + err.message, err);
  }
}

function createExpenseByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    payload = payload || {};

    const category = safeString_(payload.category || '').trim();
    const amount = toNumber_(payload.amount);
    const description = safeString_(payload.description || '').trim();
    const expenseDate = normalizeDateTimeInput_(payload.date_time || payload.date || now_());
    const updateStock = String(payload.update_stock || '').toUpperCase() === 'TRUE' || payload.update_stock === true;

    if (!category) return fail_('Kategori pengeluaran wajib dipilih.');
    if (getExpenseCategoryOptions_().indexOf(category) === -1) return fail_('Kategori pengeluaran tidak valid.');
    if (amount <= 0) return fail_('Nominal pengeluaran harus lebih dari 0.');
    if (description.length > 250) return fail_('Keterangan maksimal 250 karakter.');

    let materialId = '';
    let materialName = '';
    let qtyInput = '';
    let unitInput = '';
    let stockLogId = '';

    if (updateStock) {
      if (category !== 'Belanja Bahan') return fail_('Update stok hanya tersedia untuk kategori Belanja Bahan.');
      materialId = safeString_(payload.material_id || '').trim();
      qtyInput = toNumber_(payload.qty);
      unitInput = normalizeUnit_(payload.unit || '');
      if (!materialId) return fail_('Pilih bahan yang akan ditambahkan ke stok.');
      if (qtyInput <= 0) return fail_('Jumlah belanja bahan harus lebih dari 0.');

      const materials = getRowsAsObjects_(SHEETS.MATERIALS.name);
      const target = materials.find(function (m) { return String(m.material_id) === materialId; });
      if (!target) return fail_('Bahan tidak ditemukan.');
      const mainUnit = normalizeUnit_(target.main_unit);
      if (!unitInput) unitInput = mainUnit;
      if (!isUnitAllowedForMain_(mainUnit, unitInput)) return fail_('Satuan belanja tidak sesuai dengan satuan utama bahan.');

      const qtyBase = convertToBaseQty_(qtyInput, unitInput);
      const stockBefore = toNumber_(target.stock_base_qty);
      const avgBefore = toNumber_(target.avg_cost_per_base_unit);
      const stockAfter = roundNumber_(stockBefore + qtyBase, 4);
      const costPerBaseUnit = qtyBase > 0 ? amount / qtyBase : 0;
      const avgAfter = stockAfter > 0 ? roundNumber_(((stockBefore * avgBefore) + amount) / stockAfter, 6) : avgBefore;

      updateFirstMatch_(SHEETS.MATERIALS.name, 'material_id', materialId, {
        stock_display_qty: roundNumber_(convertBaseToDisplayQty_(stockAfter, mainUnit), 4),
        stock_base_qty: stockAfter,
        avg_cost_per_base_unit: avgAfter,
        updated_at: now_(),
      });

      stockLogId = generateId_('STL');
      materialName = target.material_name;

      appendObject_(SHEETS.STOCK_LOGS.name, {
        stock_log_id: stockLogId,
        material_id: materialId,
        material_name: materialName,
        type: 'IN',
        mode: 'ADD',
        qty_input: qtyInput,
        unit_input: unitInput,
        qty_base: roundNumber_(qtyBase, 4),
        stock_before_base: roundNumber_(stockBefore, 4),
        stock_after_base: stockAfter,
        total_cost: amount,
        cost_per_base_unit: roundNumber_(costPerBaseUnit, 6),
        source: 'EXPENSE_STOCK',
        note: description || 'Belanja bahan dari halaman Pengeluaran',
        created_by: session.username,
        created_at: expenseDate,
      });
    }

    const expenseId = generateId_('EXP');
    appendObject_(SHEETS.EXPENSES.name, {
      expense_id: expenseId,
      date_time: expenseDate,
      category: category,
      amount: roundNumber_(amount, 2),
      original_amount: roundNumber_(amount, 2),
      status: 'ACTIVE',
      source: updateStock ? 'MANUAL_STOCK_EXPENSE' : 'MANUAL',
      description: description,
      material_id: materialId,
      material_name: materialName,
      qty: updateStock ? qtyInput : '',
      unit: updateStock ? unitInput : '',
      stock_log_id: stockLogId,
      created_by: session.username,
      created_at: now_(),
      updated_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Expenses',
      action: 'CREATE_EXPENSE',
      detail: 'Admin mencatat pengeluaran ' + category + ' sebesar Rp ' + formatRupiah_(amount) + '.',
    });

    safeSyncDashboardAfterChange_();

    const filters = normalizeDashboardFilter_(payload.filters || {});
    const expensesData = buildExpensesData_(filters);
    expensesData.materials = getMaterialsForClient_().filter(function (m) { return String(m.status || 'active').toLowerCase() === 'active'; });
    expensesData.categories = getExpenseCategoryOptions_();
    expensesData.units = getMaterialUnitOptions_();
    expensesData.message = 'Pengeluaran berhasil dicatat.';

    return ok_(expensesData);
  } catch (err) {
    return fail_('Gagal mencatat pengeluaran: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function buildDashboardData_(filters) {
  const range = getDateRangeFromFilter_(filters);
  const paymentMethod = safeString_(filters.payment_method || 'ALL');

  const transactionsAll = getRowsAsObjects_(SHEETS.TRANSACTIONS.name)
    .filter(function (t) { return String(t.payment_status || '').toUpperCase() === 'PAID'; })
    .filter(function (t) { return isDateInRange_(t.date_time || t.created_at, range); });

  const transactions = transactionsAll.filter(function (t) {
    if (!paymentMethod || paymentMethod === 'ALL') return true;
    return String(t.payment_method || '') === paymentMethod;
  });

  const txIds = {};
  const txInvoice = {};
  transactions.forEach(function (t) {
    txIds[String(t.transaction_id)] = true;
    txInvoice[String(t.invoice_no)] = true;
  });

  const txIdsPeriodOnly = {};
  const txInvoicePeriodOnly = {};
  transactionsAll.forEach(function (t) {
    txIdsPeriodOnly[String(t.transaction_id)] = true;
    txInvoicePeriodOnly[String(t.invoice_no)] = true;
  });

  const items = getRowsAsObjects_(SHEETS.TRANSACTION_ITEMS.name);
  let hppTotal = 0;
  items.forEach(function (it) {
    if (txIds[String(it.transaction_id)] || txInvoice[String(it.invoice_no)]) {
      hppTotal += toNumber_(it.hpp_per_item) * toNumber_(it.qty);
    }
  });

  const omzet = transactions.reduce(function (sum, t) { return sum + toNumber_(t.grand_total); }, 0);
  const expenses = getActiveExpenses_(range);
  const totalExpenses = expenses.reduce(function (sum, e) { return sum + toNumber_(e.amount); }, 0);

  const topMap = {};
  items.forEach(function (it) {
    if (!(txIdsPeriodOnly[String(it.transaction_id)] || txInvoicePeriodOnly[String(it.invoice_no)])) return;
    const productId = safeString_(it.product_id || it.product_name);
    if (!topMap[productId]) {
      topMap[productId] = {
        product_id: productId,
        product_name: safeString_(it.product_name),
        qty: 0,
        total_sales: 0,
      };
    }
    topMap[productId].qty += toNumber_(it.qty);
    topMap[productId].total_sales += toNumber_(it.subtotal);
  });

  const topProducts = Object.keys(topMap).map(function (k) { return topMap[k]; })
    .sort(function (a, b) { return b.qty - a.qty; })
    .slice(0, 3)
    .map(function (p) {
      p.qty = roundNumber_(p.qty, 4);
      p.total_sales = roundNumber_(p.total_sales, 2);
      return p;
    });

  const paymentSummary = { Cash: 0, QRIS: 0, Transfer: 0, Lainnya: 0 };
  transactionsAll.forEach(function (t) {
    const m = safeString_(t.payment_method || 'Lainnya');
    if (paymentSummary[m] === undefined) paymentSummary.Lainnya += toNumber_(t.grand_total);
    else paymentSummary[m] += toNumber_(t.grand_total);
  });

  const recentTransactions = transactions.slice()
    .sort(function (a, b) { return String(b.date_time || b.created_at).localeCompare(String(a.date_time || a.created_at)); })
    .slice(0, 12)
    .map(function (t) {
      return {
        transaction_id: t.transaction_id,
        invoice_no: t.invoice_no,
        date_time: t.date_time,
        cashier_name: t.cashier_name,
        customer_name: t.customer_name,
        table_name: t.table_name,
        grand_total: toNumber_(t.grand_total),
        payment_method: t.payment_method,
        paid_amount: toNumber_(t.paid_amount),
        change_amount: toNumber_(t.change_amount),
      };
    });

  const expenseByCategory = groupExpensesByCategory_(expenses);

  return {
    period_label: range.label,
    filter_type: filters.type,
    start_date: range.start,
    end_date: range.end,
    payment_method: paymentMethod,
    total_omzet: roundCurrency_(omzet),
    total_pengeluaran: roundCurrency_(totalExpenses),
    total_hpp: roundCurrency_(hppTotal),
    laba_kotor: roundCurrency_(omzet - hppTotal),
    arus_kas: roundCurrency_(omzet - totalExpenses),
    transaction_count: transactions.length,
    expense_count: expenses.length,
    top_products: topProducts,
    recent_transactions: recentTransactions,
    payment_summary: paymentSummary,
    expense_by_category: expenseByCategory,
    updated_at: now_(),
  };
}

function groupExpensesByCategory_(expenses) {
  const map = {};
  expenses.forEach(function (e) {
    const category = safeString_(e.category || 'Lain-lain');
    if (!map[category]) map[category] = { category: category, amount: 0, count: 0 };
    map[category].amount += toNumber_(e.amount);
    map[category].count += 1;
  });
  return Object.keys(map).map(function (k) {
    map[k].amount = roundCurrency_(map[k].amount);
    return map[k];
  }).sort(function (a, b) { return b.amount - a.amount; });
}

function getActiveExpenses_(range) {
  return getRowsAsObjects_(SHEETS.EXPENSES.name)
    .filter(function (e) { return !isExpenseCancelled_(e); })
    .filter(function (e) { return toNumber_(e.amount) > 0; })
    .filter(function (e) { return !range || isDateInRange_(e.date_time || e.created_at, range); });
}

function normalizeDashboardFilter_(filters) {
  filters = filters || {};
  const type = safeString_(filters.type || 'TODAY').toUpperCase();
  const allowed = ['TODAY', 'LAST_7_DAYS', 'MONTH', 'CUSTOM'];
  return {
    type: allowed.indexOf(type) === -1 ? 'TODAY' : type,
    start_date: safeString_(filters.start_date || ''),
    end_date: safeString_(filters.end_date || ''),
    payment_method: safeString_(filters.payment_method || 'ALL') || 'ALL',
    category: safeString_(filters.category || 'ALL') || 'ALL',
  };
}

function getDateRangeFromFilter_(filters) {
  filters = normalizeDashboardFilter_(filters || {});
  const now = new Date();
  const today = Utilities.formatDate(now, APP.TIMEZONE, 'yyyy-MM-dd');
  let start = today;
  let end = today;
  let label = 'Hari Ini';

  if (filters.type === 'LAST_7_DAYS') {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() - 6);
    start = Utilities.formatDate(d, APP.TIMEZONE, 'yyyy-MM-dd');
    label = '7 Hari Terakhir';
  } else if (filters.type === 'MONTH') {
    start = today.slice(0, 8) + '01';
    label = 'Bulan Ini';
  } else if (filters.type === 'CUSTOM') {
    start = normalizeDateKey_(filters.start_date) || today;
    end = normalizeDateKey_(filters.end_date) || start;
    if (start > end) {
      const tmp = start;
      start = end;
      end = tmp;
    }
    label = start + ' s.d. ' + end;
  }

  return { start: start, end: end, label: label };
}

function normalizeDateKey_(value) {
  if (!value) return '';
  if (value instanceof Date) return Utilities.formatDate(value, APP.TIMEZONE, 'yyyy-MM-dd');
  const str = String(value).trim();
  const match = str.match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : '';
}

function normalizeDateTimeInput_(value) {
  if (!value) return now_();
  if (value instanceof Date) return Utilities.formatDate(value, APP.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
  const str = String(value).trim();
  if (!str) return now_();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str + ' 00:00:00';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)) return str.replace('T', ' ') + (str.length === 16 ? ':00' : '');
  return str;
}

function isDateInRange_(value, range) {
  const key = normalizeDateKey_(value);
  if (!key) return false;
  return key >= range.start && key <= range.end;
}

function getExpenseCategoryOptions_() {
  return ['Belanja Bahan', 'Operasional', 'Listrik', 'Internet/WiFi', 'Sewa', 'Gaji', 'Peralatan', 'Maintenance', 'Pra Operasional / Setup Awal', 'Lain-lain'];
}

function safeSyncDashboardAfterChange_() {
  try {
    firebasePut_('/dashboard', buildDashboardData_(normalizeDashboardFilter_({ type: 'TODAY' })));
    firebasePut_('/expenses', getRowsAsObjects_(SHEETS.EXPENSES.name));
    firebasePut_('/materials', getMaterialsForClient_());
  } catch (err) {
    // Firebase tidak boleh menggagalkan penyimpanan utama.
  }
}


/*******************************************************
 * LAPORAN HARIAN KASIR + TUTUP SHIFT - SPRINT 10
 *******************************************************/

function getCashierDailyReport(token) {
  try {
    const session = requireCashierSession_(token);
    const shift = getActiveShiftForUser_(session.user_id);
    if (!shift) return fail_('Shift kasir belum dibuka. Silakan input uang awal laci terlebih dahulu.');

    const report = buildCashierShiftReport_(shift);
    return ok_({
      report: report,
      activeShift: cleanShiftForClient_(shift),
    });
  } catch (err) {
    return fail_('Gagal memuat laporan harian kasir: ' + err.message, err);
  }
}

function closeCashierShift(token, closingCash, note) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireCashierSession_(token);
    const shift = getActiveShiftForUser_(session.user_id);
    if (!shift) return fail_('Tidak ada shift aktif yang bisa ditutup.');

    closingCash = toNumber_(closingCash);
    note = safeString_(note || '').trim();
    if (closingCash < 0) return fail_('Uang fisik saat tutup shift tidak boleh minus.');
    if (note.length > 250) return fail_('Catatan tutup shift maksimal 250 karakter.');

    const report = buildCashierShiftReport_(shift);
    const expectedCash = toNumber_(report.expected_cash);
    const difference = roundNumber_(closingCash - expectedCash, 2);
    const closeTime = now_();

    const finalNote = note || safeString_(shift.note || '');
    const updated = updateFirstMatch_(SHEETS.SHIFTS.name, 'shift_id', shift.shift_id, {
      closing_cash: closingCash,
      expected_cash: expectedCash,
      cash_difference: difference,
      status: SHIFT_STATUS.CLOSED,
      note: finalNote,
      closed_at: closeTime,
    });

    if (!updated) return fail_('Data shift tidak ditemukan saat proses tutup shift.');

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Shift',
      action: 'CLOSE_SHIFT',
      detail: 'Kasir menutup shift. Expected cash Rp ' + formatRupiah_(expectedCash) + ', uang fisik Rp ' + formatRupiah_(closingCash) + ', selisih Rp ' + formatRupiah_(difference),
    });

    const closedShift = Object.assign({}, shift, {
      closing_cash: closingCash,
      expected_cash: expectedCash,
      cash_difference: difference,
      status: SHIFT_STATUS.CLOSED,
      note: finalNote,
      closed_at: closeTime,
    });

    try {
      firebasePut_('/shifts/' + shift.shift_id, closedShift);
    } catch (firebaseErr) {
      console.error('Firebase sync tutup shift gagal, tetapi shift tetap berhasil ditutup.', firebaseErr);
    }

    report.closing_cash = closingCash;
    report.cash_difference = difference;
    report.status = SHIFT_STATUS.CLOSED;
    report.closed_at = closeTime;

    return ok_({
      message: 'Shift berhasil ditutup.',
      report: report,
      activeShift: null,
    });
  } catch (err) {
    return fail_('Gagal menutup shift: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function buildCashierShiftReport_(shift) {
  const shiftId = safeString_(shift.shift_id);
  const openingCash = toNumber_(shift.opening_cash);

  const transactions = getRowsAsObjects_(SHEETS.TRANSACTIONS.name)
    .filter(function (t) {
      return String(t.shift_id) === shiftId && String(t.payment_status || '').toUpperCase() === 'PAID';
    })
    .sort(function (a, b) {
      return String(b.date_time || b.created_at).localeCompare(String(a.date_time || a.created_at));
    });

  const txIds = {};
  const invoiceMap = {};
  transactions.forEach(function (t) {
    txIds[String(t.transaction_id)] = true;
    invoiceMap[String(t.invoice_no)] = true;
  });

  const items = getRowsAsObjects_(SHEETS.TRANSACTION_ITEMS.name).filter(function (it) {
    return txIds[String(it.transaction_id)] || invoiceMap[String(it.invoice_no)];
  });

  const paymentSummary = {
    Cash: 0,
    QRIS: 0,
    Transfer: 0,
    Lainnya: 0,
  };

  let totalOmzet = 0;
  let totalDiscount = 0;
  let totalHpp = 0;
  let totalItems = 0;

  transactions.forEach(function (t) {
    const method = safeString_(t.payment_method || 'Lainnya');
    const amount = toNumber_(t.grand_total);
    totalOmzet += amount;
    totalDiscount += toNumber_(t.discount_amount);
    if (paymentSummary[method] === undefined) paymentSummary.Lainnya += amount;
    else paymentSummary[method] += amount;
  });

  items.forEach(function (it) {
    const qty = toNumber_(it.qty);
    totalItems += qty;
    totalHpp += toNumber_(it.hpp_per_item) * qty;
  });

  const cashSales = toNumber_(paymentSummary.Cash);
  const expectedCash = roundNumber_(openingCash + cashSales, 2);
  const closingCash = toNumber_(shift.closing_cash);
  const status = safeString_(shift.status || SHIFT_STATUS.OPEN);
  const difference = status === SHIFT_STATUS.CLOSED ? roundNumber_(closingCash - expectedCash, 2) : '';

  return {
    shift_id: shiftId,
    cashier_id: safeString_(shift.cashier_id),
    cashier_name: safeString_(shift.cashier_name),
    status: status,
    opening_time: safeString_(shift.opening_time),
    closed_at: safeString_(shift.closed_at || ''),
    opening_cash: openingCash,
    closing_cash: status === SHIFT_STATUS.CLOSED ? closingCash : '',
    cash_difference: difference,
    expected_cash: expectedCash,
    cash_sales: roundNumber_(cashSales, 2),
    qris_sales: roundNumber_(paymentSummary.QRIS, 2),
    transfer_sales: roundNumber_(paymentSummary.Transfer, 2),
    other_sales: roundNumber_(paymentSummary.Lainnya, 2),
    total_omzet: roundNumber_(totalOmzet, 2),
    total_discount: roundNumber_(totalDiscount, 2),
    total_hpp: roundNumber_(totalHpp, 2),
    gross_profit: roundNumber_(totalOmzet - totalHpp, 2),
    transaction_count: transactions.length,
    item_count: roundNumber_(totalItems, 4),
    note: safeString_(shift.note || ''),
    transactions: transactions.map(function (t) {
      return {
        transaction_id: safeString_(t.transaction_id),
        invoice_no: safeString_(t.invoice_no),
        date_time: safeString_(t.date_time || t.created_at),
        customer_name: safeString_(t.customer_name || 'Pelanggan Umum'),
        table_name: safeString_(t.table_name || ''),
        payment_method: safeString_(t.payment_method || ''),
        subtotal: toNumber_(t.subtotal),
        discount_amount: toNumber_(t.discount_amount),
        grand_total: toNumber_(t.grand_total),
        paid_amount: toNumber_(t.paid_amount),
        change_amount: toNumber_(t.change_amount),
      };
    }),
  };
}


function ensureSprint20AllocationColumns_() {
  ensureSheet_(SHEETS.ALLOCATION_TARGETS.name, SHEETS.ALLOCATION_TARGETS.headers);
}

function getAllocationTargetsForAdmin(token) {
  try {
    requireAdminSession_(token);
    return ok_({
      targets: getAllocationTargetsForClient_(),
      categories: getAllocationCategoryOptions_(),
      frequencies: getAllocationFrequencyOptions_(),
      summary: buildAllocationTargetSummary_(30),
    });
  } catch (err) {
    return fail_('Gagal memuat target alokasi: ' + err.message, err);
  }
}

function saveAllocationTargetsByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireAdminSession_(token);
    payload = payload || {};
    const targets = Array.isArray(payload.targets) ? payload.targets : [];

    const sheet = getSpreadsheet_().getSheetByName(SHEETS.ALLOCATION_TARGETS.name);
    if (!sheet) ensureSheet_(SHEETS.ALLOCATION_TARGETS.name, SHEETS.ALLOCATION_TARGETS.headers);
    clearSheetDataRows_(SHEETS.ALLOCATION_TARGETS.name);

    targets.forEach(function (raw) {
      raw = raw || {};
      const name = safeString_(raw.target_name).trim();
      const category = safeString_(raw.category || 'Lain-lain').trim();
      const frequency = normalizeAllocationFrequency_(raw.frequency || 'MONTHLY');
      const amount = toNumber_(raw.amount);
      const status = String(raw.status || 'active').toLowerCase() === 'inactive' ? 'inactive' : 'active';
      const note = safeString_(raw.note).trim();
      if (!name && amount <= 0) return;
      if (!name) throw new Error('Nama target alokasi wajib diisi.');
      if (amount < 0) throw new Error('Nominal target tidak boleh minus.');
      if (amount === 0) return;
      const amounts = convertAllocationAmounts_(amount, frequency);
      appendObject_(SHEETS.ALLOCATION_TARGETS.name, {
        target_id: raw.target_id || generateId_('ALT'),
        target_name: name,
        category: category,
        frequency: frequency,
        amount: roundNumber_(amount, 2),
        daily_amount: amounts.daily,
        weekly_amount: amounts.weekly,
        monthly_amount: amounts.monthly,
        status: status,
        note: note,
        created_by: session.username,
        created_at: now_(),
        updated_at: now_(),
      });
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Accounting',
      action: 'SAVE_ALLOCATION_TARGETS',
      detail: 'Admin memperbarui target alokasi kas harian/mingguan/bulanan.',
    });

    try { firebasePut_('/allocationTargets', getActiveAllocationTargets_()); } catch (e) {}

    const filters = normalizeDashboardFilter_((payload && payload.filters) || { type: 'TODAY' });
    return ok_({
      message: 'Target alokasi berhasil disimpan.',
      targets: getAllocationTargetsForClient_(),
      accounting: buildAccountingSummary_(filters),
      filters: filters,
    });
  } catch (err) {
    return fail_('Gagal menyimpan target alokasi: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function getAllocationTargetsForClient_() {
  return getRowsAsObjects_(SHEETS.ALLOCATION_TARGETS.name).map(cleanAllocationTargetForClient_);
}

function getActiveAllocationTargets_() {
  return getAllocationTargetsForClient_().filter(function (t) {
    return String(t.status || 'active').toLowerCase() === 'active';
  });
}

function cleanAllocationTargetForClient_(row) {
  row = row || {};
  const frequency = normalizeAllocationFrequency_(row.frequency || 'MONTHLY');
  const amount = toNumber_(row.amount);
  const amounts = convertAllocationAmounts_(amount, frequency);
  return {
    target_id: safeString_(row.target_id),
    target_name: safeString_(row.target_name),
    category: safeString_(row.category || 'Lain-lain'),
    frequency: frequency,
    amount: roundNumber_(amount, 2),
    daily_amount: roundNumber_(toNumber_(row.daily_amount) || amounts.daily, 2),
    weekly_amount: roundNumber_(toNumber_(row.weekly_amount) || amounts.weekly, 2),
    monthly_amount: roundNumber_(toNumber_(row.monthly_amount) || amounts.monthly, 2),
    status: safeString_(row.status || 'active'),
    note: safeString_(row.note),
    created_by: safeString_(row.created_by),
    created_at: safeString_(row.created_at),
    updated_at: safeString_(row.updated_at),
  };
}

function normalizeAllocationFrequency_(frequency) {
  frequency = String(frequency || '').trim().toUpperCase();
  if (frequency === 'DAILY' || frequency === 'HARIAN') return 'DAILY';
  if (frequency === 'WEEKLY' || frequency === 'MINGGUAN') return 'WEEKLY';
  return 'MONTHLY';
}

function convertAllocationAmounts_(amount, frequency) {
  amount = toNumber_(amount);
  frequency = normalizeAllocationFrequency_(frequency);
  let daily = 0;
  let weekly = 0;
  let monthly = 0;
  if (frequency === 'DAILY') {
    daily = amount;
    weekly = amount * 7;
    monthly = amount * 30;
  } else if (frequency === 'WEEKLY') {
    daily = amount / 7;
    weekly = amount;
    monthly = amount * 4;
  } else {
    daily = amount / 30;
    weekly = (amount / 30) * 7;
    monthly = amount;
  }
  return {
    daily: roundNumber_(daily, 2),
    weekly: roundNumber_(weekly, 2),
    monthly: roundNumber_(monthly, 2),
  };
}

function buildAllocationTargetSummary_(days, options) {
  options = options || {};
  days = Math.max(1, toNumber_(days) || 1);
  let sourceTargets = getActiveAllocationTargets_();
  if (options.exclude_auto_restock) {
    sourceTargets = sourceTargets.filter(function (t) { return !isAutoRestockTarget_(t); });
  }
  const targets = sourceTargets.map(function (t) {
    const periodAmount = toNumber_(t.daily_amount) * days;
    return Object.assign({}, t, {
      daily_amount: roundCurrency_(t.daily_amount),
      weekly_amount: roundCurrency_(t.weekly_amount),
      monthly_amount: roundCurrency_(t.monthly_amount),
      period_amount: roundCurrency_(periodAmount),
    });
  });
  const totalDaily = targets.reduce(function (s, t) { return s + toNumber_(t.daily_amount); }, 0);
  const totalPeriod = targets.reduce(function (s, t) { return s + toNumber_(t.period_amount); }, 0);
  const byCategoryMap = {};
  targets.forEach(function (t) {
    const key = t.category || 'Lain-lain';
    if (!byCategoryMap[key]) byCategoryMap[key] = { category: key, daily_amount: 0, period_amount: 0 };
    byCategoryMap[key].daily_amount += toNumber_(t.daily_amount);
    byCategoryMap[key].period_amount += toNumber_(t.period_amount);
  });
  const byCategory = Object.keys(byCategoryMap).map(function (key) {
    return {
      category: key,
      daily_amount: roundCurrency_(byCategoryMap[key].daily_amount),
      period_amount: roundCurrency_(byCategoryMap[key].period_amount),
    };
  }).sort(function (a, b) { return b.period_amount - a.period_amount; });
  return {
    targets: targets,
    by_category: byCategory,
    total_daily_amount: roundCurrency_(totalDaily),
    total_period_amount: roundCurrency_(totalPeriod),
    days: days,
  };
}

function getAllocationCategoryOptions_() {
  return ['Restock Bahan', 'Listrik', 'Internet/WiFi', 'Sewa', 'Gaji', 'Peralatan', 'Maintenance', 'Dana Darurat', 'Pra Operasional / Setup Awal', 'Lain-lain'];
}

function getAllocationFrequencyOptions_() {
  return [
    { value: 'DAILY', label: 'Harian' },
    { value: 'WEEKLY', label: 'Mingguan' },
    { value: 'MONTHLY', label: 'Bulanan' },
  ];
}

function isAutoRestockTarget_(target) {
  const category = safeString_(target && target.category).toLowerCase();
  const name = safeString_(target && target.target_name).toLowerCase();
  return category.indexOf('restock') !== -1 || name.indexOf('restock') !== -1 || name.indexOf('bahan baku') !== -1;
}

function getAutoRestockBufferPercent_() {
  const settings = getSettingsObject_();
  const percent = toNumber_(settings.auto_restock_buffer_percent);
  if (percent < 0) return 0;
  if (percent > 100) return 100;
  return percent || 0;
}


/*******************************************************
 * AKUNTANSI DASAR MODE RINGKAS - SPRINT 11
 *******************************************************/

function saveEquityTransactionByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireAdminSession_(token);
    ensureSheet_(SHEETS.EQUITY_TRANSACTIONS.name, SHEETS.EQUITY_TRANSACTIONS.headers);
    payload = payload || {};
    const type = normalizeEquityType_(payload.type);
    const amount = toNumber_(payload.amount);
    const cashAccount = normalizeEquityCashAccount_(payload.cash_account || 'Cash');
    const description = safeString_(payload.description || '').trim();
    const dateTime = normalizeDateTimeInput_(payload.date_time || payload.date || now_());

    if (!type) return fail_('Jenis transaksi modal tidak valid.');
    if (amount <= 0) return fail_('Nominal transaksi modal harus lebih dari 0.');
    if (!cashAccount) return fail_('Pilih akun kas/bank yang dipakai.');
    if (description.length > 250) return fail_('Keterangan maksimal 250 karakter.');

    const equityId = generateId_('EQT');
    appendObject_(SHEETS.EQUITY_TRANSACTIONS.name, {
      equity_id: equityId,
      date_time: dateTime,
      type: type,
      amount: roundCurrency_(amount),
      cash_account: cashAccount,
      description: description,
      created_by: session.username,
      created_at: now_(),
      status: 'ACTIVE',
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Accounting',
      action: 'SAVE_EQUITY_TRANSACTION',
      detail: 'Admin mencatat ' + getEquityTypeLabel_(type) + ' sebesar Rp ' + formatRupiah_(amount) + '.',
    });

    const filters = normalizeDashboardFilter_(payload.filters || {});
    const accounting = buildAccountingSummary_(filters);
    try {
      firebasePut_('/accounting/summary', accounting);
      firebasePut_('/accounting/equity_transactions', getEquityTransactionsForClient_(getDateRangeFromFilter_(filters)));
    } catch (err) {}

    return ok_({
      message: getEquityTypeLabel_(type) + ' berhasil dicatat.',
      accounting: accounting,
    });
  } catch (err) {
    return fail_('Gagal mencatat modal/prive: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function normalizeEquityType_(type) {
  type = safeString_(type || '').toUpperCase();
  if (type === 'SETOR_MODAL' || type === 'PRIVE' || type === 'KOREKSI_MODAL') return type;
  return '';
}

function getEquityTypeLabel_(type) {
  type = normalizeEquityType_(type);
  if (type === 'SETOR_MODAL') return 'Setor Modal';
  if (type === 'PRIVE') return 'Prive Pemilik';
  if (type === 'KOREKSI_MODAL') return 'Koreksi Modal';
  return 'Transaksi Modal';
}

function normalizeEquityCashAccount_(value) {
  value = safeString_(value || '').trim();
  const allowed = ['Cash', 'Bank', 'QRIS'];
  return allowed.indexOf(value) === -1 ? '' : value;
}

function getEquityCashAccountCode_(value) {
  value = normalizeEquityCashAccount_(value) || 'Cash';
  if (value === 'Bank') return '103';
  if (value === 'QRIS') return '102';
  return '101';
}

function getActiveEquityTransactions_(range) {
  return getRowsAsObjects_(SHEETS.EQUITY_TRANSACTIONS.name)
    .filter(function (e) { return String(e.status || 'ACTIVE').toUpperCase() !== 'CANCELLED'; })
    .filter(function (e) { return !range || isDateInRange_(e.date_time || e.created_at, range); });
}

function getEquityTransactionsForClient_(range) {
  return getActiveEquityTransactions_(range)
    .sort(function (a, b) { return String(b.date_time || b.created_at).localeCompare(String(a.date_time || a.created_at)); })
    .map(function (e) {
      return {
        equity_id: safeString_(e.equity_id),
        date_time: safeString_(e.date_time),
        type: normalizeEquityType_(e.type),
        type_label: getEquityTypeLabel_(e.type),
        amount: roundCurrency_(e.amount),
        cash_account: normalizeEquityCashAccount_(e.cash_account) || 'Cash',
        description: safeString_(e.description),
        created_by: safeString_(e.created_by),
        created_at: safeString_(e.created_at),
      };
    });
}

function getAccountingSummary(token, filters) {
  try {
    requireAdminSession_(token);
    filters = normalizeDashboardFilter_(filters || {});
    const accounting = buildAccountingSummary_(filters);
    try {
      accounting.complete = buildAccountingComplete_(filters, accounting);
    } catch (completeErr) {
      accounting.complete_error = completeErr.message;
    }
    return ok_({
      accounting: accounting,
      filters: filters,
    });
  } catch (err) {
    return fail_('Gagal memuat akuntansi: ' + err.message, err);
  }
}

function saveOpeningBalanceByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const session = requireAdminSession_(token);
    payload = payload || {};

    const date = normalizeDateKey_(payload.date || now_()) || Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyy-MM-dd');
    const cashOpening = toNumber_(payload.cash_opening);
    const bankOpening = toNumber_(payload.bank_opening);
    const qrisOpening = toNumber_(payload.qris_opening);
    const inventoryOpening = toNumber_(payload.inventory_opening);
    const equipmentOpening = toNumber_(payload.equipment_opening);
    const prepaidOpening = toNumber_(payload.prepaid_opening);
    const liabilityOpening = toNumber_(payload.liability_opening);
    const note = safeString_(payload.note || '').trim();

    const nums = [cashOpening, bankOpening, qrisOpening, inventoryOpening, equipmentOpening, prepaidOpening, liabilityOpening];
    if (nums.some(function (n) { return n < 0; })) return fail_('Nilai modal awal tidak boleh minus.');
    if (note.length > 250) return fail_('Catatan modal awal maksimal 250 karakter.');

    const totalAssets = cashOpening + bankOpening + qrisOpening + inventoryOpening + equipmentOpening + prepaidOpening;
    const ownerCapital = totalAssets - liabilityOpening;

    appendObject_(SHEETS.OPENING_BALANCES.name, {
      opening_id: generateId_('OPN'),
      date: date,
      cash_opening: cashOpening,
      bank_opening: bankOpening,
      qris_opening: qrisOpening,
      inventory_opening: inventoryOpening,
      equipment_opening: equipmentOpening,
      prepaid_opening: prepaidOpening,
      liability_opening: liabilityOpening,
      owner_capital: ownerCapital,
      note: note,
      created_by: session.username,
      created_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Accounting',
      action: 'SAVE_OPENING_BALANCE',
      detail: 'Admin menyimpan modal awal sebesar Rp ' + formatRupiah_(ownerCapital) + '.',
    });

    const filters = normalizeDashboardFilter_(payload.filters || {});
    const accounting = buildAccountingSummary_(filters);
    try {
      firebasePut_('/accounting/summary', accounting);
      firebasePut_('/accounting/opening_balances', getRowsAsObjects_(SHEETS.OPENING_BALANCES.name));
    } catch (err) {
      // Firebase tidak boleh menggagalkan penyimpanan utama.
    }

    return ok_({
      message: 'Modal awal berhasil disimpan.',
      accounting: accounting,
    });
  } catch (err) {
    return fail_('Gagal menyimpan modal awal: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}


function buildRestockMaterialPlan_(range, bufferPercent) {
  bufferPercent = toNumber_(bufferPercent);
  const paidTransactions = getRowsAsObjects_(SHEETS.TRANSACTIONS.name)
    .filter(function (t) { return String(t.payment_status || '').toUpperCase() === 'PAID'; })
    .filter(function (t) { return isDateInRange_(t.date_time || t.created_at, range); });

  const paidTxnMap = {};
  paidTransactions.forEach(function (t) { paidTxnMap[String(t.transaction_id)] = true; });

  const items = getRowsAsObjects_(SHEETS.TRANSACTION_ITEMS.name)
    .filter(function (it) { return paidTxnMap[String(it.transaction_id)]; });

  const recipesByProduct = {};
  getRowsAsObjects_(SHEETS.PRODUCT_RECIPES.name).forEach(function (r) {
    const pid = String(r.product_id || '');
    if (!recipesByProduct[pid]) recipesByProduct[pid] = [];
    recipesByProduct[pid].push(r);
  });

  const materialsById = {};
  getMaterialsForClient_().forEach(function (m) {
    if (String(m.status || 'active').toLowerCase() !== 'active') return;
    materialsById[String(m.material_id)] = m;
  });

  const paidRestockByMaterial = {};
  getRowsAsObjects_(SHEETS.STOCK_LOGS.name)
    .filter(function (l) { return isDateInRange_(l.created_at, range); })
    .filter(function (l) {
      const type = String(l.type || '').toUpperCase();
      const mode = String(l.mode || '').toUpperCase();
      const source = String(l.source || '').toUpperCase();
      return type === 'IN' && mode === 'ADD' && source !== 'OPENING_STOCK';
    })
    .forEach(function (l) {
      const mid = String(l.material_id || '');
      if (!mid) return;
      paidRestockByMaterial[mid] = toNumber_(paidRestockByMaterial[mid]) + toNumber_(l.total_cost);
    });

  const grouped = {};
  Object.keys(materialsById).forEach(function (mid) {
    const material = materialsById[mid] || {};
    grouped[mid] = {
      material_id: mid,
      material_name: safeString_(material.material_name || 'Bahan'),
      base_unit: safeString_(material.base_unit || getBaseUnit_(material.main_unit) || material.main_unit || ''),
      main_unit: safeString_(material.main_unit || ''),
      current_stock_base: toNumber_(material.stock_base_qty),
      min_stock_base: toNumber_(material.min_stock_base_qty),
      avg_cost_per_base_unit: toNumber_(material.avg_cost_per_base_unit),
      used_qty_base: 0,
      used_cost: 0,
      products: {},
    };
  });

  items.forEach(function (it) {
    const qtySold = toNumber_(it.qty);
    const recipeRows = recipesByProduct[String(it.product_id)] || [];
    recipeRows.forEach(function (r) {
      const mid = String(r.material_id || '');
      if (!mid) return;
      const material = materialsById[mid] || {};
      const qtyBase = toNumber_(r.qty_used_base) * qtySold;
      const costPerBase = toNumber_(r.cost_per_unit) || toNumber_(material.avg_cost_per_base_unit);
      const cost = qtyBase * costPerBase;
      if (!grouped[mid]) {
        grouped[mid] = {
          material_id: mid,
          material_name: safeString_(r.material_name || material.material_name || 'Bahan'),
          base_unit: safeString_(material.base_unit || r.unit_used || ''),
          main_unit: safeString_(material.main_unit || r.unit_used || ''),
          current_stock_base: toNumber_(material.stock_base_qty),
          min_stock_base: toNumber_(material.min_stock_base_qty),
          avg_cost_per_base_unit: toNumber_(material.avg_cost_per_base_unit) || costPerBase,
          used_qty_base: 0,
          used_cost: 0,
          products: {},
        };
      }
      if (!toNumber_(grouped[mid].avg_cost_per_base_unit) && costPerBase > 0) grouped[mid].avg_cost_per_base_unit = costPerBase;
      grouped[mid].used_qty_base += qtyBase;
      grouped[mid].used_cost += cost;
      const productName = safeString_(it.product_name || 'Produk');
      grouped[mid].products[productName] = toNumber_(grouped[mid].products[productName]) + qtySold;
    });
  });

  let totalUsageCost = 0;
  let totalSuggestedBudget = 0;
  let totalPaidRestock = 0;
  let totalRemainingBudget = 0;

  const materials = Object.keys(grouped).map(function (mid) {
    const row = grouped[mid];
    const usedCost = row.used_cost;
    const bufferAmount = usedCost * bufferPercent / 100;
    const usageBufferQtyBase = row.used_qty_base * (1 + (bufferPercent / 100));
    const minShortageBase = Math.max(0, row.min_stock_base - row.current_stock_base);
    const avg = toNumber_(row.avg_cost_per_base_unit);
    const paidRestock = toNumber_(paidRestockByMaterial[mid]);
    const coveredQtyBase = avg > 0 ? paidRestock / avg : 0;
    const usageRemainingQtyBase = Math.max(0, usageBufferQtyBase - coveredQtyBase);
    const remainingQtyBase = Math.max(minShortageBase, usageRemainingQtyBase);
    const suggestedQtyBase = minShortageBase + usageBufferQtyBase;
    const suggestedBudget = avg > 0 ? suggestedQtyBase * avg : usedCost + bufferAmount;
    const remainingBudget = avg > 0 ? remainingQtyBase * avg : Math.max(0, suggestedBudget - paidRestock);
    const stockAfterPlanBase = row.current_stock_base + remainingQtyBase;
    const status = row.current_stock_base <= 0
        ? 'PRIORITAS HABIS'
        : row.min_stock_base > 0 && row.current_stock_base < row.min_stock_base
          ? 'PRIORITAS MENIPIS'
          : remainingBudget <= 0
            ? 'TERTUTUP'
          : 'PERLU DISIHKAN';

    totalUsageCost += usedCost;
    totalSuggestedBudget += suggestedBudget;
    totalPaidRestock += Math.min(paidRestock, suggestedBudget);
    totalRemainingBudget += remainingBudget;

    return {
      material_id: row.material_id,
      material_name: row.material_name,
      base_unit: row.base_unit,
      used_qty_base: roundNumber_(row.used_qty_base, 4),
      used_cost: roundCurrency_(usedCost),
      buffer_amount: roundCurrency_(bufferAmount),
      suggested_budget: roundCurrency_(suggestedBudget),
      paid_restock: roundCurrency_(paidRestock),
      remaining_budget: roundCurrency_(remainingBudget),
      suggested_qty_base: roundNumber_(suggestedQtyBase, 4),
      remaining_qty_base: roundNumber_(remainingQtyBase, 4),
      current_stock_base: roundNumber_(row.current_stock_base, 4),
      min_stock_base: roundNumber_(row.min_stock_base, 4),
      status: status,
      product_count: Object.keys(row.products).length,
      products: Object.keys(row.products).slice(0, 5).map(function (name) {
        return { product_name: name, qty_sold: roundNumber_(row.products[name], 4) };
      }),
      min_shortage_base: roundNumber_(minShortageBase, 4),
      usage_buffer_qty_base: roundNumber_(usageBufferQtyBase, 4),
      usage_remaining_qty_base: roundNumber_(usageRemainingQtyBase, 4),
      stock_after_plan_base: roundNumber_(stockAfterPlanBase, 4),
    };
  }).filter(function (r) {
    return toNumber_(r.remaining_budget) > 0 || toNumber_(r.remaining_qty_base) > 0 || r.status === 'PRIORITAS HABIS' || r.status === 'PRIORITAS MENIPIS';
  }).sort(function (a, b) {
    const priority = { 'PRIORITAS HABIS': 4, 'PRIORITAS MENIPIS': 3, 'PERLU DISIHKAN': 2, 'TERTUTUP': 1 };
    const ap = priority[a.status] || 0;
    const bp = priority[b.status] || 0;
    if (bp !== ap) return bp - ap;
    return toNumber_(b.remaining_budget) - toNumber_(a.remaining_budget) || toNumber_(b.used_cost) - toNumber_(a.used_cost);
  });

  return {
    buffer_percent: roundNumber_(bufferPercent, 2),
    total_usage_cost: roundCurrency_(totalUsageCost),
    total_suggested_budget: roundCurrency_(totalSuggestedBudget),
    total_paid_restock: roundCurrency_(totalPaidRestock),
    total_remaining_budget: roundCurrency_(totalRemainingBudget),
    materials: materials,
    top_materials: materials.slice(0, 8),
  };
}

function buildAccountingSummary_(filters) {
  filters = normalizeDashboardFilter_(filters || {});
  const range = getDateRangeFromFilter_(filters);
  const days = getPeriodDayCount_(range.start, range.end);

  const opening = getLatestOpeningBalance_();
  const dashboard = buildDashboardData_(filters);

  const transactions = getRowsAsObjects_(SHEETS.TRANSACTIONS.name)
    .filter(function (t) { return String(t.payment_status || '').toUpperCase() === 'PAID'; })
    .filter(function (t) { return isDateInRange_(t.date_time || t.created_at, range); });

  const paymentSummary = { Cash: 0, QRIS: 0, Transfer: 0, Lainnya: 0 };
  transactions.forEach(function (t) {
    const method = safeString_(t.payment_method || 'Lainnya');
    if (paymentSummary[method] === undefined) paymentSummary.Lainnya += toNumber_(t.grand_total);
    else paymentSummary[method] += toNumber_(t.grand_total);
  });

  const expenses = getActiveExpenses_(range);

  let materialPurchases = 0;
  let operationalExpenses = 0;
  expenses.forEach(function (e) {
    const amount = toNumber_(e.amount);
    if (String(e.category || '') === 'Belanja Bahan') materialPurchases += amount;
    else operationalExpenses += amount;
  });

  const currentInventoryValue = getCurrentInventoryValue_();
  const openingCashLike = toNumber_(opening.cash_opening) + toNumber_(opening.bank_opening) + toNumber_(opening.qris_opening);
  const equityTransactions = getEquityTransactionsForClient_(range);
  const additionalCapital = equityTransactions
    .filter(function (e) { return e.type === 'SETOR_MODAL' || e.type === 'KOREKSI_MODAL'; })
    .reduce(function (s, e) { return s + toNumber_(e.amount); }, 0);
  const ownerDrawings = equityTransactions
    .filter(function (e) { return e.type === 'PRIVE'; })
    .reduce(function (s, e) { return s + toNumber_(e.amount); }, 0);
  const cashMovementEstimate = openingCashLike + dashboard.total_omzet - dashboard.total_pengeluaran + additionalCapital - ownerDrawings;
  const grossProfit = dashboard.total_omzet - dashboard.total_hpp;
  const operatingProfit = grossProfit - operationalExpenses;

  const equipmentValue = toNumber_(opening.equipment_opening);
  const monthlyDepreciationEstimate = equipmentValue > 0 ? equipmentValue / 60 : 0;
  const dailyDepreciationEstimate = monthlyDepreciationEstimate / 30;
  const periodDepreciationReserve = dailyDepreciationEstimate * days;
  const allocationSummary = buildAllocationTargetSummary_(days, { exclude_auto_restock: true });
  const allocationTargetReserve = toNumber_(allocationSummary.total_period_amount);
  const restockBufferPercent = getAutoRestockBufferPercent_();
  const restockMaterialPlan = buildRestockMaterialPlan_(range, restockBufferPercent);
  // Cadangan restock mengikuti kebutuhan per bahan agar ringkasan sama dengan daftar rekomendasi.
  const automaticRestockBase = toNumber_(restockMaterialPlan.total_usage_cost);
  const automaticRestockBuffer = automaticRestockBase * restockBufferPercent / 100;
  const automaticRestockNeed = toNumber_(restockMaterialPlan.total_suggested_budget);
  const restockCoveredByPurchases = toNumber_(restockMaterialPlan.total_paid_restock);
  const automaticRestockReserve = toNumber_(restockMaterialPlan.total_remaining_budget);

  const assetsEstimate = cashMovementEstimate + currentInventoryValue + equipmentValue + toNumber_(opening.prepaid_opening);
  const liabilitiesEstimate = toNumber_(opening.liability_opening);
  const equityEstimate = assetsEstimate - liabilitiesEstimate;

  const operatingCashAfterDrawings = toNumber_(dashboard.arus_kas) - ownerDrawings;
  const profitBasedSafeLimit = operatingProfit - ownerDrawings - automaticRestockReserve - periodDepreciationReserve - allocationTargetReserve;
  const cashBasedSafeLimit = operatingCashAfterDrawings - automaticRestockReserve - periodDepreciationReserve - allocationTargetReserve;
  const periodCashLimit = Math.max(0, operatingCashAfterDrawings);
  const rawSafeProfit = Math.min(profitBasedSafeLimit, cashBasedSafeLimit, periodCashLimit);
  const safeProfit = Math.max(0, rawSafeProfit);
  const statusMessage = operatingProfit <= 0
    ? 'Belum aman ambil profit. Fokus tutup HPP dan pengeluaran operasional dulu.'
    : dashboard.arus_kas < 0
      ? 'Jangan ambil profit dulu. Laba produk ada, tetapi arus kas periode ini masih minus karena uang keluar lebih besar dari omzet.'
      : safeProfit <= 0
        ? 'Operasional mulai positif, tetapi kas periode ini belum cukup setelah target alokasi/cadangan/restock tersisa.'
        : 'Profit tunai sementara aman. Angka ini sudah dibatasi oleh arus kas periode, sisa target restock, target alokasi, dan cadangan alat.';

  return {
    mode: 'RINGKAS',
    period_label: range.label,
    filter_type: filters.type,
    start_date: range.start,
    end_date: range.end,
    period_days: days,
    opening: cleanOpeningBalanceForClient_(opening),
    opening_exists: !!opening.opening_id,
    total_omzet: roundCurrency_(dashboard.total_omzet),
    total_hpp: roundCurrency_(dashboard.total_hpp),
    total_pengeluaran: roundCurrency_(dashboard.total_pengeluaran),
    material_purchases: roundCurrency_(materialPurchases),
    operational_expenses: roundCurrency_(operationalExpenses),
    gross_profit: roundCurrency_(grossProfit),
    operating_profit: roundCurrency_(operatingProfit),
    arus_kas: roundCurrency_(dashboard.arus_kas),
    payment_summary: paymentSummary,
    current_inventory_value: roundCurrency_(currentInventoryValue),
    cash_position_estimate: roundCurrency_(cashMovementEstimate),
    assets_estimate: roundCurrency_(assetsEstimate),
    liabilities_estimate: roundCurrency_(liabilitiesEstimate),
    equity_estimate: roundCurrency_(equityEstimate),
    depreciation: {
      monthly_estimate: roundCurrency_(monthlyDepreciationEstimate),
      daily_estimate: roundCurrency_(dailyDepreciationEstimate),
      period_reserve_suggestion: roundCurrency_(periodDepreciationReserve),
      note: 'Mode ringkas hanya menampilkan penyusutan sebagai catatan/cadangan. Belum mengurangi laba operasional.',
    },
    cash_allocation: {
      restock_minimum: roundCurrency_(automaticRestockReserve),
      automatic_restock_base: roundCurrency_(automaticRestockBase),
      restock_buffer_percent: roundNumber_(restockBufferPercent, 2),
      restock_buffer: roundCurrency_(automaticRestockBuffer),
      automatic_restock_need: roundCurrency_(automaticRestockNeed),
      restock_covered_by_purchases: roundCurrency_(restockCoveredByPurchases),
      automatic_restock_reserve: roundCurrency_(automaticRestockReserve),
      operational_expense_cover: roundCurrency_(operationalExpenses),
      equipment_reserve: roundCurrency_(periodDepreciationReserve),
      allocation_target_reserve: roundCurrency_(allocationTargetReserve),
      total_required_allocation: roundCurrency_(automaticRestockReserve + periodDepreciationReserve + allocationTargetReserve),
      profit_based_safe_limit: roundCurrency_(profitBasedSafeLimit),
      cash_safe_limit: roundCurrency_(cashBasedSafeLimit),
      operating_cash_after_drawings: roundCurrency_(operatingCashAfterDrawings),
      allocation_targets: allocationSummary.targets,
      allocation_by_category: allocationSummary.by_category,
      allocation_daily_total: allocationSummary.total_daily_amount,
      allocation_period_total: allocationSummary.total_period_amount,
      restock_material_plan: restockMaterialPlan,
      safe_owner_profit: roundCurrency_(safeProfit),
      status_message: statusMessage,
    },
    equity: {
      additional_capital: roundCurrency_(additionalCapital),
      owner_drawings: roundCurrency_(ownerDrawings),
      net_equity_movement: roundCurrency_(additionalCapital - ownerDrawings),
      transactions: equityTransactions.slice(0, 10),
    },
    recent_openings: getRowsAsObjects_(SHEETS.OPENING_BALANCES.name)
      .sort(function (a, b) { return String(b.created_at || b.date).localeCompare(String(a.created_at || a.date)); })
      .slice(0, 5)
      .map(cleanOpeningBalanceForClient_),
    updated_at: now_(),
  };
}

function getLatestOpeningBalance_() {
  const rows = getRowsAsObjects_(SHEETS.OPENING_BALANCES.name);
  if (!rows.length) {
    return {
      opening_id: '',
      date: '',
      cash_opening: 0,
      bank_opening: 0,
      qris_opening: 0,
      inventory_opening: 0,
      equipment_opening: 0,
      prepaid_opening: 0,
      liability_opening: 0,
      owner_capital: 0,
      note: '',
      created_by: '',
      created_at: '',
    };
  }
  return rows.sort(function (a, b) {
    const byDate = String(b.date || '').localeCompare(String(a.date || ''));
    if (byDate !== 0) return byDate;
    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
  })[0];
}

function cleanOpeningBalanceForClient_(row) {
  row = row || {};
  return {
    opening_id: safeString_(row.opening_id),
    date: safeString_(row.date),
    cash_opening: toNumber_(row.cash_opening),
    bank_opening: toNumber_(row.bank_opening),
    qris_opening: toNumber_(row.qris_opening),
    inventory_opening: toNumber_(row.inventory_opening),
    equipment_opening: toNumber_(row.equipment_opening),
    prepaid_opening: toNumber_(row.prepaid_opening),
    liability_opening: toNumber_(row.liability_opening),
    owner_capital: toNumber_(row.owner_capital),
    note: safeString_(row.note),
    created_by: safeString_(row.created_by),
    created_at: safeString_(row.created_at),
  };
}

function getCurrentInventoryValue_() {
  const materials = getRowsAsObjects_(SHEETS.MATERIALS.name);
  return roundNumber_(materials.reduce(function (sum, m) {
    if (String(m.status || 'active').toLowerCase() !== 'active') return sum;
    return sum + (toNumber_(m.stock_base_qty) * toNumber_(m.avg_cost_per_base_unit));
  }, 0), 2);
}

function getPeriodDayCount_(start, end) {
  try {
    const a = new Date(start + 'T00:00:00');
    const b = new Date(end + 'T00:00:00');
    const diff = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
    return Math.max(1, diff || 1);
  } catch (err) {
    return 1;
  }
}


/*******************************************************
 * AKUNTANSI DASAR MODE LENGKAP - SPRINT 12
 *******************************************************/

function getAccountingFullReport(token, filters) {
  try {
    requireAdminSession_(token);
    filters = normalizeDashboardFilter_(filters || {});
    const summary = buildAccountingSummary_(filters);
    return ok_({
      accounting: summary,
      complete: buildAccountingComplete_(filters, summary),
      filters: filters,
    });
  } catch (err) {
    return fail_('Gagal memuat akuntansi lengkap: ' + err.message, err);
  }
}

function buildAccountingComplete_(filters, summary) {
  filters = normalizeDashboardFilter_(filters || {});
  const range = getDateRangeFromFilter_(filters);
  summary = summary || buildAccountingSummary_(filters);

  const accounts = getRowsAsObjects_(SHEETS.CHART_OF_ACCOUNTS.name)
    .filter(function (a) { return String(a.status || 'active').toLowerCase() === 'active'; })
    .sort(function (a, b) { return String(a.account_code).localeCompare(String(b.account_code)); })
    .map(cleanAccountForClient_);
  const accountMap = buildAccountMap_(accounts);

  const journals = buildVirtualAccountingJournals_(range, accountMap);
  const trialBalance = buildTrialBalanceFromJournals_(journals, accounts);
  const incomeStatement = buildIncomeStatementFromTrial_(trialBalance, summary);
  const capitalStatement = buildCapitalStatement_(summary, incomeStatement);
  const balanceSheet = buildBalanceSheetFromTrial_(trialBalance, summary, incomeStatement, capitalStatement);
  const cashFlow = buildCashFlowReport_(range, summary);
  const ledger = buildLedgerReport_(journals, accounts).slice(0, 12);
  const reconciliation = buildPaymentReconciliationReport_(range);

  return {
    period_label: range.label,
    start_date: range.start,
    end_date: range.end,
    accounts: accounts,
    journal_entries: journals.slice(0, 80),
    ledger: ledger,
    trial_balance: trialBalance,
    income_statement: incomeStatement,
    capital_statement: capitalStatement,
    balance_sheet: balanceSheet,
    cash_flow: cashFlow,
    reconciliation: reconciliation,
    notes: [
      'Mode lengkap ini dibuat otomatis dari transaksi kasir, pengeluaran, stok, dan modal awal.',
      'Jurnal yang tampil adalah jurnal sistem/virtual agar laporan bisa dibaca tanpa admin input debit-kredit manual.',
      'Penyusutan masih menggunakan estimasi sederhana: nilai peralatan awal dibagi 60 bulan.',
    ],
    updated_at: now_(),
  };
}

function cleanAccountForClient_(row) {
  return {
    account_id: safeString_(row.account_id),
    account_code: safeString_(row.account_code),
    account_name: safeString_(row.account_name),
    account_type: safeString_(row.account_type),
    normal_balance: safeString_(row.normal_balance),
    is_system: safeString_(row.is_system),
    status: safeString_(row.status || 'active'),
  };
}

function buildAccountMap_(accounts) {
  const map = {};
  accounts.forEach(function (a) {
    map[String(a.account_code)] = a;
  });
  return map;
}

function accountName_(accountMap, code, fallback) {
  return accountMap[String(code)] ? accountMap[String(code)].account_name : fallback;
}

function makeJournal_(dateTime, source, sourceId, description, lines) {
  return {
    journal_id: generateId_('JRN'),
    date_time: dateTime || now_(),
    source: source || 'SYSTEM',
    source_id: sourceId || '',
    description: description || '',
    lines: lines.map(function (l) {
      return {
        line_id: generateId_('JNL'),
        account_code: safeString_(l.account_code),
        account_name: safeString_(l.account_name),
        debit: roundNumber_(toNumber_(l.debit), 2),
        credit: roundNumber_(toNumber_(l.credit), 2),
      };
    }),
  };
}

function buildVirtualAccountingJournals_(range, accountMap) {
  const journals = [];
  const opening = getLatestOpeningBalance_();

  if (opening && opening.opening_id && (!opening.date || opening.date <= range.end)) {
    const lines = [];
    pushLineIfAmount_(lines, '101', accountName_(accountMap, '101', 'Kas Tunai'), opening.cash_opening, 0);
    pushLineIfAmount_(lines, '103', accountName_(accountMap, '103', 'Bank'), opening.bank_opening, 0);
    pushLineIfAmount_(lines, '102', accountName_(accountMap, '102', 'Kas QRIS'), opening.qris_opening, 0);
    pushLineIfAmount_(lines, '120', accountName_(accountMap, '120', 'Persediaan Bahan'), opening.inventory_opening, 0);
    pushLineIfAmount_(lines, '150', accountName_(accountMap, '150', 'Peralatan'), opening.equipment_opening, 0);
    pushLineIfAmount_(lines, '130', accountName_(accountMap, '130', 'Sewa Dibayar di Muka'), opening.prepaid_opening, 0);
    pushLineIfAmount_(lines, '201', accountName_(accountMap, '201', 'Utang Usaha'), 0, opening.liability_opening);
    pushLineIfAmount_(lines, '301', accountName_(accountMap, '301', 'Modal Pemilik'), 0, opening.owner_capital);
    if (lines.length) {
      journals.push(makeJournal_(opening.date + ' 00:00:00', 'OPENING', opening.opening_id, 'Modal awal pembukuan', lines));
    }
  }

  const items = getRowsAsObjects_(SHEETS.TRANSACTION_ITEMS.name);
  const hppByTx = {};
  items.forEach(function (it) {
    const txId = safeString_(it.transaction_id || it.invoice_no);
    if (!txId) return;
    hppByTx[txId] = (hppByTx[txId] || 0) + (toNumber_(it.hpp_per_item) * toNumber_(it.qty));
  });

  getRowsAsObjects_(SHEETS.TRANSACTIONS.name)
    .filter(function (t) { return String(t.payment_status || '').toUpperCase() === 'PAID'; })
    .filter(function (t) { return isDateInRange_(t.date_time || t.created_at, range); })
    .forEach(function (t) {
      const amount = toNumber_(t.grand_total);
      const method = safeString_(t.payment_method || 'Cash');
      const cashAccount = method === 'QRIS' ? '102' : method === 'Transfer' ? '103' : '101';
      const txKey = safeString_(t.transaction_id || t.invoice_no);
      const invoice = safeString_(t.invoice_no || txKey);
      const dateTime = safeString_(t.date_time || t.created_at || now_());
      const linesSale = [];
      pushLineIfAmount_(linesSale, cashAccount, accountName_(accountMap, cashAccount, method === 'QRIS' ? 'Kas QRIS' : method === 'Transfer' ? 'Bank' : 'Kas Tunai'), amount, 0);
      pushLineIfAmount_(linesSale, '401', accountName_(accountMap, '401', 'Penjualan'), 0, amount);
      if (linesSale.length) journals.push(makeJournal_(dateTime, 'TRANSACTION', txKey, 'Penjualan ' + invoice + ' - ' + method, linesSale));

      const hpp = toNumber_(hppByTx[txKey] || hppByTx[invoice]);
      if (hpp > 0) {
        journals.push(makeJournal_(dateTime, 'HPP', txKey, 'HPP produk terjual ' + invoice, [
          { account_code: '501', account_name: accountName_(accountMap, '501', 'HPP'), debit: hpp, credit: 0 },
          { account_code: '120', account_name: accountName_(accountMap, '120', 'Persediaan Bahan'), debit: 0, credit: hpp },
        ]));
      }
    });

  getActiveExpenses_(range)
    .forEach(function (e) {
      const amount = toNumber_(e.amount);
      if (amount <= 0) return;
      const category = safeString_(e.category || 'Lain-lain');
      const desc = safeString_(e.description || category);
      const dateTime = safeString_(e.date_time || e.created_at || now_());
      const expenseId = safeString_(e.expense_id || generateId_('EXP'));
      let debitAccount = '601';
      let debitName = 'Beban Operasional';
      if (category === 'Belanja Bahan') { debitAccount = '120'; debitName = 'Persediaan Bahan'; }
      else if (category === 'Sewa') { debitAccount = '602'; debitName = 'Beban Sewa'; }
      else if (category === 'Gaji') { debitAccount = '603'; debitName = 'Beban Gaji'; }
      else if (category === 'Operasional') { debitAccount = '601'; debitName = 'Beban Operasional'; }
      else if (category === 'Peralatan') { debitAccount = '150'; debitName = 'Peralatan'; }
      else if (category === 'Maintenance') { debitAccount = '601'; debitName = 'Beban Maintenance'; }
      journals.push(makeJournal_(dateTime, 'EXPENSE', expenseId, 'Pengeluaran: ' + desc, [
        { account_code: debitAccount, account_name: accountName_(accountMap, debitAccount, debitName), debit: amount, credit: 0 },
        { account_code: '101', account_name: accountName_(accountMap, '101', 'Kas Tunai'), debit: 0, credit: amount },
      ]));
    });

  getActiveEquityTransactions_(range).forEach(function (e) {
    const amount = toNumber_(e.amount);
    if (amount <= 0) return;
    const type = normalizeEquityType_(e.type);
    const cashAccount = getEquityCashAccountCode_(e.cash_account);
    const cashName = accountName_(accountMap, cashAccount, cashAccount === '103' ? 'Bank' : cashAccount === '102' ? 'Kas QRIS' : 'Kas Tunai');
    const dateTime = safeString_(e.date_time || e.created_at || now_());
    const equityId = safeString_(e.equity_id || generateId_('EQT'));
    const desc = safeString_(e.description || getEquityTypeLabel_(type));
    if (type === 'SETOR_MODAL' || type === 'KOREKSI_MODAL') {
      journals.push(makeJournal_(dateTime, 'EQUITY', equityId, getEquityTypeLabel_(type) + ': ' + desc, [
        { account_code: cashAccount, account_name: cashName, debit: amount, credit: 0 },
        { account_code: '301', account_name: accountName_(accountMap, '301', 'Modal Pemilik'), debit: 0, credit: amount },
      ]));
    } else if (type === 'PRIVE') {
      journals.push(makeJournal_(dateTime, 'EQUITY', equityId, 'Prive Pemilik: ' + desc, [
        { account_code: '302', account_name: accountName_(accountMap, '302', 'Prive Pemilik'), debit: amount, credit: 0 },
        { account_code: cashAccount, account_name: cashName, debit: 0, credit: amount },
      ]));
    }
  });

  const openingEquipment = toNumber_(opening.equipment_opening);
  if (openingEquipment > 0) {
    const days = getPeriodDayCount_(range.start, range.end);
    const depreciation = openingEquipment / 60 / 30 * days;
    if (depreciation > 0) {
      journals.push(makeJournal_(range.end + ' 23:59:00', 'ADJUSTMENT', 'DEP-' + range.end, 'Estimasi penyusutan peralatan periode ini', [
        { account_code: '605', account_name: accountName_(accountMap, '605', 'Beban Penyusutan'), debit: depreciation, credit: 0 },
        { account_code: '151', account_name: accountName_(accountMap, '151', 'Akumulasi Penyusutan Peralatan'), debit: 0, credit: depreciation },
      ]));
    }
  }

  return journals.sort(function (a, b) { return String(a.date_time).localeCompare(String(b.date_time)); });
}

function pushLineIfAmount_(lines, accountCode, accountName, debit, credit) {
  debit = toNumber_(debit);
  credit = toNumber_(credit);
  if (debit <= 0 && credit <= 0) return;
  lines.push({ account_code: accountCode, account_name: accountName, debit: debit, credit: credit });
}

function buildTrialBalanceFromJournals_(journals, accounts) {
  const by = {};
  accounts.forEach(function (a) {
    by[a.account_code] = {
      account_code: a.account_code,
      account_name: a.account_name,
      account_type: a.account_type,
      normal_balance: a.normal_balance,
      debit: 0,
      credit: 0,
      balance: 0,
    };
  });
  journals.forEach(function (j) {
    (j.lines || []).forEach(function (l) {
      const code = safeString_(l.account_code);
      if (!by[code]) {
        by[code] = { account_code: code, account_name: l.account_name, account_type: 'Lainnya', normal_balance: 'Debit', debit: 0, credit: 0, balance: 0 };
      }
      by[code].debit += toNumber_(l.debit);
      by[code].credit += toNumber_(l.credit);
    });
  });
  const rows = Object.keys(by).map(function (code) {
    const r = by[code];
    const normalCredit = String(r.normal_balance).toLowerCase() === 'kredit';
    r.debit = roundNumber_(r.debit, 2);
    r.credit = roundNumber_(r.credit, 2);
    r.balance = roundNumber_(normalCredit ? r.credit - r.debit : r.debit - r.credit, 2);
    return r;
  }).filter(function (r) { return r.debit || r.credit || r.balance; })
    .sort(function (a, b) { return String(a.account_code).localeCompare(String(b.account_code)); });

  const totalDebit = roundNumber_(rows.reduce(function (s, r) { return s + r.debit; }, 0), 2);
  const totalCredit = roundNumber_(rows.reduce(function (s, r) { return s + r.credit; }, 0), 2);
  return {
    rows: rows,
    total_debit: totalDebit,
    total_credit: totalCredit,
    difference: roundNumber_(totalDebit - totalCredit, 2),
    is_balance: Math.abs(totalDebit - totalCredit) < 0.01,
  };
}

function getTrialBalanceRow_(trial, code) {
  const rows = (trial && trial.rows) || [];
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i].account_code) === String(code)) return rows[i];
  }
  return { debit: 0, credit: 0, balance: 0 };
}

function buildIncomeStatementFromTrial_(trial, summary) {
  const sales = toNumber_(getTrialBalanceRow_(trial, '401').balance);
  const hpp = toNumber_(getTrialBalanceRow_(trial, '501').balance);
  const depreciation = toNumber_(getTrialBalanceRow_(trial, '605').balance);
  const expenseRows = (trial.rows || []).filter(function (r) {
    return String(r.account_code).indexOf('60') === 0 && String(r.account_code) !== '605';
  });
  const otherOperating = expenseRows.reduce(function (s, r) { return s + toNumber_(r.balance); }, 0);
  const grossProfit = sales - hpp;
  const totalOperatingExpenses = otherOperating + depreciation;
  const netIncome = grossProfit - totalOperatingExpenses;
  return {
    sales: roundCurrency_(sales),
    hpp: roundCurrency_(hpp),
    gross_profit: roundCurrency_(grossProfit),
    operating_expenses: roundCurrency_(otherOperating),
    depreciation_expense: roundCurrency_(depreciation),
    total_operating_expenses: roundCurrency_(totalOperatingExpenses),
    net_income: roundCurrency_(netIncome),
    rows: [
      { label: 'Penjualan', amount: roundCurrency_(sales) },
      { label: 'HPP Produk Terjual', amount: roundCurrency_(hpp) },
      { label: 'Laba Kotor', amount: roundCurrency_(grossProfit), highlight: true },
      { label: 'Beban Operasional', amount: roundCurrency_(otherOperating) },
      { label: 'Beban Penyusutan', amount: roundCurrency_(depreciation) },
      { label: 'Laba Bersih Akuntansi', amount: roundCurrency_(netIncome), highlight: true },
    ],
  };
}

function buildCapitalStatement_(summary, incomeStatement) {
  const opening = (summary && summary.opening) || getLatestOpeningBalance_();
  const beginningCapital = toNumber_(opening.owner_capital);
  const equity = (summary && summary.equity) || {};
  const additionalCapital = toNumber_(equity.additional_capital);
  const prive = toNumber_(equity.owner_drawings);
  const netIncome = toNumber_(incomeStatement.net_income);
  const endingCapital = beginningCapital + additionalCapital + netIncome - prive;
  return {
    beginning_capital: roundCurrency_(beginningCapital),
    additional_capital: additionalCapital,
    net_income: roundCurrency_(netIncome),
    prive: prive,
    ending_capital: roundCurrency_(endingCapital),
  };
}

function buildBalanceSheetFromTrial_(trial, summary, incomeStatement, capitalStatement) {
  const assets = [
    balanceSheetItem_(trial, '101', 'Kas Tunai'),
    balanceSheetItem_(trial, '102', 'Kas QRIS'),
    balanceSheetItem_(trial, '103', 'Bank'),
    balanceSheetItem_(trial, '120', 'Persediaan Bahan'),
    balanceSheetItem_(trial, '130', 'Sewa Dibayar di Muka'),
    balanceSheetItem_(trial, '150', 'Peralatan'),
    balanceSheetContraItem_(trial, '151', 'Akumulasi Penyusutan Peralatan'),
  ].filter(function (x) { return Math.abs(toNumber_(x.amount)) > 0.001; });
  const totalAssets = roundCurrency_(assets.reduce(function (s, r) { return s + toNumber_(r.amount); }, 0));
  const liability = balanceSheetItem_(trial, '201', 'Utang Usaha');
  const liabilities = Math.abs(toNumber_(liability.amount)) > 0.001 ? [liability] : [];
  const totalLiabilities = roundCurrency_(liabilities.reduce(function (s, r) { return s + toNumber_(r.amount); }, 0));
  const equities = [
    { account_code: '301', account_name: 'Modal Akhir Pemilik', amount: roundCurrency_(capitalStatement.ending_capital) },
  ];
  const totalEquity = roundCurrency_(equities.reduce(function (s, r) { return s + toNumber_(r.amount); }, 0));
  const rightSide = roundCurrency_(totalLiabilities + totalEquity);
  return {
    assets: assets,
    liabilities: liabilities,
    equity: equities,
    total_assets: totalAssets,
    total_liabilities: totalLiabilities,
    total_equity: totalEquity,
    total_liabilities_equity: rightSide,
    difference: roundCurrency_(totalAssets - rightSide),
    is_balance: Math.abs(totalAssets - rightSide) < 1,
  };
}

function balanceSheetItem_(trial, code, fallbackName) {
  const r = getTrialBalanceRow_(trial, code);
  return { account_code: code, account_name: r.account_name || fallbackName, amount: roundCurrency_(r.balance) };
}

function balanceSheetContraItem_(trial, code, fallbackName) {
  const r = getTrialBalanceRow_(trial, code);
  return { account_code: code, account_name: r.account_name || fallbackName, amount: roundCurrency_(-Math.abs(toNumber_(r.balance))) };
}

function buildCashFlowReport_(range, summary) {
  const transactions = getRowsAsObjects_(SHEETS.TRANSACTIONS.name)
    .filter(function (t) { return String(t.payment_status || '').toUpperCase() === 'PAID'; })
    .filter(function (t) { return isDateInRange_(t.date_time || t.created_at, range); });
  const salesCashIn = transactions.reduce(function (s, t) { return s + toNumber_(t.grand_total); }, 0);
  const expenses = getActiveExpenses_(range);
  const materialOut = expenses.filter(function (e) { return String(e.category) === 'Belanja Bahan'; }).reduce(function (s, e) { return s + toNumber_(e.amount); }, 0);
  const operatingOut = expenses.filter(function (e) { return ['Belanja Bahan', 'Peralatan'].indexOf(String(e.category)) === -1; }).reduce(function (s, e) { return s + toNumber_(e.amount); }, 0);
  const investmentOut = expenses.filter(function (e) { return String(e.category) === 'Peralatan'; }).reduce(function (s, e) { return s + toNumber_(e.amount); }, 0);
  const equityRows = getEquityTransactionsForClient_(range);
  const capitalIn = equityRows.filter(function (e) { return e.type === 'SETOR_MODAL' || e.type === 'KOREKSI_MODAL'; }).reduce(function (s, e) { return s + toNumber_(e.amount); }, 0);
  const ownerDrawings = equityRows.filter(function (e) { return e.type === 'PRIVE'; }).reduce(function (s, e) { return s + toNumber_(e.amount); }, 0);
  const operatingNet = salesCashIn - materialOut - operatingOut;
  const financingNet = capitalIn - ownerDrawings;
  return {
    operating: [
      { label: 'Penerimaan penjualan', amount: roundCurrency_(salesCashIn) },
      { label: 'Pembelian bahan', amount: roundCurrency_(-materialOut) },
      { label: 'Beban operasional cash', amount: roundCurrency_(-operatingOut) },
      { label: 'Arus kas bersih operasional', amount: roundCurrency_(operatingNet), highlight: true },
    ],
    investing: [
      { label: 'Pembelian peralatan', amount: roundCurrency_(-investmentOut) },
    ],
    financing: [
      { label: 'Setor modal pemilik', amount: roundCurrency_(capitalIn) },
      { label: 'Prive pemilik', amount: roundCurrency_(-ownerDrawings) },
      { label: 'Arus kas bersih pendanaan', amount: roundCurrency_(financingNet), highlight: true },
    ],
    net_cash_flow: roundCurrency_(operatingNet - investmentOut + financingNet),
  };
}

function buildLedgerReport_(journals, accounts) {
  const accountMap = {};
  accounts.forEach(function (a) { accountMap[a.account_code] = a; });
  const ledgerMap = {};
  journals.forEach(function (j) {
    (j.lines || []).forEach(function (l) {
      const code = safeString_(l.account_code);
      if (!ledgerMap[code]) ledgerMap[code] = [];
      ledgerMap[code].push({
        date_time: j.date_time,
        description: j.description,
        debit: toNumber_(l.debit),
        credit: toNumber_(l.credit),
      });
    });
  });
  return Object.keys(ledgerMap).sort().map(function (code) {
    const acc = accountMap[code] || { account_code: code, account_name: code, normal_balance: 'Debit' };
    let running = 0;
    const normalCredit = String(acc.normal_balance).toLowerCase() === 'kredit';
    const rows = ledgerMap[code].map(function (r) {
      running += normalCredit ? toNumber_(r.credit) - toNumber_(r.debit) : toNumber_(r.debit) - toNumber_(r.credit);
      return {
        date_time: r.date_time,
        description: r.description,
        debit: roundNumber_(r.debit, 2),
        credit: roundNumber_(r.credit, 2),
        balance: roundNumber_(running, 2),
      };
    });
    return {
      account_code: code,
      account_name: acc.account_name,
      rows: rows.slice(-10),
      ending_balance: roundNumber_(running, 2),
    };
  });
}

function buildPaymentReconciliationReport_(range) {
  const reconRows = getRowsAsObjects_(SHEETS.PAYMENT_RECONCILIATION.name);
  const reconMap = {};
  reconRows.forEach(function (r) { reconMap[safeString_(r.transaction_id || r.invoice_no)] = r; });
  return getRowsAsObjects_(SHEETS.TRANSACTIONS.name)
    .filter(function (t) { return String(t.payment_status || '').toUpperCase() === 'PAID'; })
    .filter(function (t) { return ['QRIS', 'Transfer'].indexOf(String(t.payment_method)) !== -1; })
    .filter(function (t) { return isDateInRange_(t.date_time || t.created_at, range); })
    .slice(0, 50)
    .map(function (t) {
      const key = safeString_(t.transaction_id || t.invoice_no);
      const recon = reconMap[key] || reconMap[safeString_(t.invoice_no)] || {};
      return {
        transaction_id: key,
        invoice_no: safeString_(t.invoice_no),
        date_time: safeString_(t.date_time || t.created_at),
        payment_method: safeString_(t.payment_method),
        amount: toNumber_(t.grand_total),
        status: safeString_(recon.status || (String(t.payment_method) === 'QRIS' ? 'Belum Cair' : 'Perlu Cek')), 
        settlement_date: safeString_(recon.settlement_date || ''),
        note: safeString_(recon.note || ''),
      };
    });
}


/*******************************************************
 * SPRINT 13 - FINALISASI, HEALTH CHECK, BACKUP, HARDENING RINGAN
 *******************************************************/

function getSystemHealthReport(token) {
  try {
    const session = requireAdminSession_(token);
    const report = buildSystemHealthReport_();
    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'System',
      action: 'HEALTH_CHECK',
      detail: 'Admin menjalankan pemeriksaan sistem.',
    });
    return ok_({ report: report });
  } catch (err) {
    return fail_(err.message, err);
  }
}

function runSystemMaintenance(token, action) {
  try {
    const session = requireAdminSession_(token);
    action = String(action || '').trim();

    if (action === 'SETUP_DATABASE') {
      repairDatabaseStructureOnly_();
      writeActivityLog_({
        user_id: session.user_id,
        username: session.username,
        role: session.role,
        module: 'System',
        action: 'REPAIR_DATABASE_STRUCTURE',
        detail: 'Admin menjalankan perbaikan struktur database tanpa mengisi ulang data contoh.',
      });
      return ok_({ message: 'Struktur database berhasil dicek. Data contoh tidak diisi ulang.', report: buildSystemHealthReport_() });
    }

    if (action === 'RESET_OPERATIONAL_DATA') {
      return ok_(resetOperationalData_(session));
    }

    if (action === 'SYNC_FIREBASE') {
      const result = syncInitialDataToFirebase();
      writeActivityLog_({
        user_id: session.user_id,
        username: session.username,
        role: session.role,
        module: 'System',
        action: 'SYNC_FIREBASE',
        detail: 'Admin menjalankan sinkronisasi Firebase dari aplikasi.',
      });
      return ok_({ message: 'Sinkronisasi Firebase selesai.', firebase: result, report: buildSystemHealthReport_() });
    }

    throw new Error('Aksi maintenance tidak dikenali.');
  } catch (err) {
    return fail_(err.message, err);
  }
}

function createSystemBackup(token) {
  try {
    const session = requireAdminSession_(token);
    const ss = getSpreadsheet_();
    const file = DriveApp.getFileById(ss.getId());
    const folder = DriveApp.getFolderById(ensureAssetsFolder_());
    const stamp = Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyyMMdd-HHmmss');
    const copy = file.makeCopy('Backup POS Kasir - ' + stamp, folder);

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'System',
      action: 'CREATE_BACKUP',
      detail: 'Backup spreadsheet dibuat: ' + copy.getName(),
    });

    return ok_({
      message: 'Backup berhasil dibuat di Google Drive.',
      name: copy.getName(),
      url: copy.getUrl(),
      created_at: now_(),
    });
  } catch (err) {
    return fail_(err.message, err);
  }
}

function buildSystemHealthReport_() {
  const warnings = [];
  const errors = [];
  const sheets = [];
  let totalRows = 0;
  let missingSheets = 0;
  let missingHeaders = 0;

  Object.keys(SHEETS).forEach(function (key) {
    const cfg = SHEETS[key];
    const sheet = getSpreadsheet_().getSheetByName(cfg.name);
    if (!sheet) {
      missingSheets += 1;
      errors.push('Sheet hilang: ' + cfg.name);
      sheets.push({ name: cfg.name, status: 'ERROR', rows: 0, missing_headers: cfg.headers });
      return;
    }
    const existingHeaders = sheet.getLastColumn() > 0
      ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h || '').trim(); })
      : [];
    const miss = cfg.headers.filter(function (h) { return existingHeaders.indexOf(h) === -1; });
    if (miss.length) {
      missingHeaders += miss.length;
      warnings.push('Sheet ' + cfg.name + ' kurang kolom: ' + miss.join(', '));
    }
    const rowCount = Math.max(sheet.getLastRow() - 1, 0);
    totalRows += rowCount;
    sheets.push({
      name: cfg.name,
      status: miss.length ? 'WARNING' : 'OK',
      rows: rowCount,
      missing_headers: miss,
    });
  });

  const users = getRowsAsObjects_(SHEETS.USERS.name);
  const activeAdmins = users.filter(function (u) { return String(u.role) === ROLES.ADMIN && String(u.status || '').toLowerCase() === 'active'; });
  const activeCashiers = users.filter(function (u) { return String(u.role) === ROLES.CASHIER && String(u.status || '').toLowerCase() === 'active'; });
  if (!activeAdmins.length) errors.push('Tidak ada Admin aktif. Minimal harus ada 1 Admin aktif.');
  if (!activeCashiers.length) warnings.push('Belum ada Kasir aktif. Transaksi kasir tidak bisa dipakai tanpa akun kasir aktif.');

  const shifts = getRowsAsObjects_(SHEETS.SHIFTS.name);
  const openShiftByCashier = {};
  shifts.forEach(function (s) {
    if (String(s.status || '').toUpperCase() !== SHIFT_STATUS.OPEN) return;
    const key = String(s.cashier_id || s.cashier_name || 'unknown');
    openShiftByCashier[key] = (openShiftByCashier[key] || 0) + 1;
  });
  Object.keys(openShiftByCashier).forEach(function (cashierKey) {
    if (openShiftByCashier[cashierKey] > 1) warnings.push('Kasir memiliki lebih dari 1 shift OPEN: ' + cashierKey);
  });

  const materials = getRowsAsObjects_(SHEETS.MATERIALS.name);
  const materialNegatives = materials.filter(function (m) { return toNumber_(m.stock_base_qty) < 0; });
  if (materialNegatives.length) errors.push('Ada stok bahan negatif: ' + materialNegatives.map(function (m) { return m.material_name; }).join(', '));
  const materialLow = materials.filter(function (m) {
    return String(m.status || '').toLowerCase() === 'active' && toNumber_(m.min_stock_base_qty) > 0 && toNumber_(m.stock_base_qty) <= toNumber_(m.min_stock_base_qty);
  });

  const products = getRowsAsObjects_(SHEETS.PRODUCTS.name);
  const recipes = getRowsAsObjects_(SHEETS.PRODUCT_RECIPES.name);
  const recipeProductMap = {};
  recipes.forEach(function (r) { recipeProductMap[String(r.product_id)] = true; });
  const recipeWithoutBom = products.filter(function (p) {
    return String(p.status || '').toLowerCase() === 'active' && String(p.stock_mode || '').toUpperCase() === 'RECIPE' && !recipeProductMap[String(p.product_id)];
  });
  if (recipeWithoutBom.length) warnings.push('Produk mode Resep/BOM belum punya resep: ' + recipeWithoutBom.map(function (p) { return p.product_name; }).join(', '));

  const transactions = getRowsAsObjects_(SHEETS.TRANSACTIONS.name);
  const paidTransactions = transactions.filter(function (t) { return String(t.payment_status || '').toUpperCase() === 'PAID'; });
  const unpaidOrders = getRowsAsObjects_(SHEETS.ORDERS.name).filter(function (o) { return String(o.payment_status || '').toUpperCase() === 'UNPAID'; });
  const activeKds = getRowsAsObjects_(SHEETS.KDS.name).filter(function (k) { return String(k.kitchen_status || '').toUpperCase() !== 'DONE' && String(k.kitchen_status || '').toUpperCase() !== 'CANCELLED'; });
  const reserved = getRowsAsObjects_(SHEETS.RESERVED_STOCK.name).filter(function (r) { return String(r.status || '').toUpperCase() === 'RESERVED'; });
  const openingBalances = getRowsAsObjects_(SHEETS.OPENING_BALANCES.name);
  if (!openingBalances.length) warnings.push('Modal awal belum diisi. Akuntansi tetap jalan, tetapi laporan akan lebih akurat setelah modal awal diisi.');

  const now = now_();
  const scorePenalty = (errors.length * 25) + (warnings.length * 6) + (missingSheets * 20) + Math.min(missingHeaders, 10) * 2;
  const score = Math.max(0, Math.min(100, 100 - scorePenalty));
  const status = errors.length ? 'ERROR' : warnings.length ? 'WARNING' : 'OK';

  const recommendations = [];
  if (missingSheets || missingHeaders) recommendations.push('Klik tombol Perbaiki Struktur Database agar sheet dan kolom kembali lengkap.');
  if (!openingBalances.length) recommendations.push('Isi modal awal dari menu Akuntansi Dasar agar laporan neraca dan perubahan modal lebih akurat.');
  if (recipeWithoutBom.length) recommendations.push('Lengkapi resep/BOM pada produk yang memakai mode resep.');
  if (materialLow.length) recommendations.push('Cek bahan stok menipis dan lakukan restock bila perlu.');
  if (!recommendations.length) recommendations.push('Sistem terlihat stabil. Lanjutkan pengujian transaksi end-to-end dari Admin dan Kasir.');

  return {
    app: publicApp_(),
    checked_at: now,
    status: status,
    score: score,
    errors: errors,
    warnings: warnings,
    recommendations: recommendations,
    sheets: sheets,
    stats: {
      total_sheets: sheets.length,
      total_rows: totalRows,
      active_admins: activeAdmins.length,
      active_cashiers: activeCashiers.length,
      products: products.length,
      materials: materials.length,
      low_stock_materials: materialLow.length,
      paid_transactions: paidTransactions.length,
      unpaid_orders: unpaidOrders.length,
      active_kds: activeKds.length,
      reserved_stock_rows: reserved.length,
      opening_balances: openingBalances.length,
    },
  };
}


/*******************************************************
 * SPRINT 19 - KOREKSI PENGELUARAN, MODAL AWAL, DAN AUDIT
 *******************************************************/

function ensureSheetColumns_(sheetName, headersToAdd) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet) return;
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  let headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });
  headersToAdd.forEach(function (h) {
    if (headers.indexOf(h) === -1) {
      sheet.getRange(1, headers.length + 1).setValue(h);
      headers.push(h);
    }
  });
}

function ensureSprint19CorrectionColumns_() {
  ensureSheetColumns_(SHEETS.EXPENSES.name, [
    'status', 'original_amount', 'correction_reason', 'corrected_by', 'corrected_at',
    'cancel_reason', 'cancelled_by', 'cancelled_at'
  ]);
  ensureSheetColumns_(SHEETS.OPENING_BALANCES.name, [
    'status', 'correction_reason', 'corrected_by', 'corrected_at', 'updated_at'
  ]);
}

function getExpenseById_(expenseId) {
  expenseId = safeString_(expenseId || '').trim();
  if (!expenseId) return null;
  const rows = getRowsAsObjects_(SHEETS.EXPENSES.name);
  return rows.find(function (e) { return String(e.expense_id) === expenseId; }) || null;
}

function isExpenseCancelled_(e) {
  return String(e.status || 'ACTIVE').toUpperCase() === 'CANCELLED';
}

function assertManualExpenseEditable_(expense) {
  if (!expense) throw new Error('Pengeluaran tidak ditemukan.');
  if (isExpenseCancelled_(expense)) throw new Error('Pengeluaran sudah dibatalkan.');
  if (safeString_(expense.stock_log_id || '').trim()) {
    throw new Error('Pengeluaran ini terkait stok bahan. Untuk menjaga Average Cost dan stok tetap aman, koreksi stok-linked belum diedit langsung. Batalkan/koreksi melalui alur stok atau buat penyesuaian baru.');
  }
  const source = String(expense.source || '').toUpperCase();
  if (source.indexOf('STOCK') !== -1 || source === 'AUTO_STOCK') {
    throw new Error('Pengeluaran otomatis dari stok tidak boleh diedit langsung dari halaman Pengeluaran.');
  }
}

function updateExpenseByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireAdminSession_(token);
    payload = payload || {};
    const expenseId = safeString_(payload.expense_id || '').trim();
    const expense = getExpenseById_(expenseId);
    assertManualExpenseEditable_(expense);

    const category = safeString_(payload.category || '').trim();
    const amount = toNumber_(payload.amount);
    const description = safeString_(payload.description || '').trim();
    const expenseDate = normalizeDateTimeInput_(payload.date_time || payload.date || expense.date_time || now_());
    const reason = safeString_(payload.correction_reason || '').trim();

    if (!category) return fail_('Kategori pengeluaran wajib dipilih.');
    if (getExpenseCategoryOptions_().indexOf(category) === -1) return fail_('Kategori pengeluaran tidak valid.');
    if (amount <= 0) return fail_('Nominal pengeluaran harus lebih dari 0.');
    if (!reason) return fail_('Alasan koreksi wajib diisi.');
    if (description.length > 250) return fail_('Keterangan maksimal 250 karakter.');
    if (reason.length > 250) return fail_('Alasan koreksi maksimal 250 karakter.');

    const oldAmount = toNumber_(expense.amount);
    updateFirstMatch_(SHEETS.EXPENSES.name, 'expense_id', expenseId, {
      date_time: expenseDate,
      category: category,
      amount: roundNumber_(amount, 2),
      original_amount: expense.original_amount || oldAmount,
      description: description,
      status: 'ACTIVE',
      correction_reason: reason,
      corrected_by: session.username,
      corrected_at: now_(),
      updated_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Expenses',
      action: 'UPDATE_EXPENSE',
      detail: 'Admin mengoreksi pengeluaran ' + expenseId + ' dari Rp ' + formatRupiah_(oldAmount) + ' menjadi Rp ' + formatRupiah_(amount) + '. Alasan: ' + reason,
    });

    safeSyncDashboardAfterChange_();
    syncExpensesToFirebase_();

    const filters = normalizeDashboardFilter_(payload.filters || {});
    const data = buildExpensesData_(filters);
    data.materials = getMaterialsForClient_().filter(function (m) { return String(m.status || 'active').toLowerCase() === 'active'; });
    data.categories = getExpenseCategoryOptions_();
    data.units = getMaterialUnitOptions_();
    data.message = 'Pengeluaran berhasil dikoreksi.';
    return ok_(data);
  } catch (err) {
    return fail_('Gagal mengoreksi pengeluaran: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function cancelExpenseByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireAdminSession_(token);
    payload = payload || {};
    const expenseId = safeString_(payload.expense_id || '').trim();
    const expense = getExpenseById_(expenseId);
    assertManualExpenseEditable_(expense);

    const reason = safeString_(payload.cancel_reason || payload.reason || '').trim();
    if (!reason) return fail_('Alasan pembatalan wajib diisi.');
    if (reason.length > 250) return fail_('Alasan pembatalan maksimal 250 karakter.');

    const oldAmount = toNumber_(expense.amount);
    updateFirstMatch_(SHEETS.EXPENSES.name, 'expense_id', expenseId, {
      original_amount: expense.original_amount || oldAmount,
      amount: 0,
      status: 'CANCELLED',
      cancel_reason: reason,
      cancelled_by: session.username,
      cancelled_at: now_(),
      updated_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Expenses',
      action: 'CANCEL_EXPENSE',
      detail: 'Admin membatalkan pengeluaran ' + expenseId + ' sebesar Rp ' + formatRupiah_(oldAmount) + '. Alasan: ' + reason,
    });

    safeSyncDashboardAfterChange_();
    syncExpensesToFirebase_();

    const filters = normalizeDashboardFilter_(payload.filters || {});
    const data = buildExpensesData_(filters);
    data.materials = getMaterialsForClient_().filter(function (m) { return String(m.status || 'active').toLowerCase() === 'active'; });
    data.categories = getExpenseCategoryOptions_();
    data.units = getMaterialUnitOptions_();
    data.message = 'Pengeluaran berhasil dibatalkan.';
    return ok_(data);
  } catch (err) {
    return fail_('Gagal membatalkan pengeluaran: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function correctOpeningBalanceByAdmin(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const session = requireAdminSession_(token);
    payload = payload || {};

    const openingId = safeString_(payload.opening_id || '').trim() || safeString_((getLatestOpeningBalance_() || {}).opening_id || '').trim();
    if (!openingId) return saveOpeningBalanceByAdmin(token, payload);

    const reason = safeString_(payload.correction_reason || '').trim();
    if (!reason) return fail_('Alasan koreksi modal awal wajib diisi.');
    if (reason.length > 250) return fail_('Alasan koreksi maksimal 250 karakter.');

    const date = normalizeDateKey_(payload.date || now_()) || Utilities.formatDate(new Date(), APP.TIMEZONE, 'yyyy-MM-dd');
    const cashOpening = toNumber_(payload.cash_opening);
    const bankOpening = toNumber_(payload.bank_opening);
    const qrisOpening = toNumber_(payload.qris_opening);
    const inventoryOpening = toNumber_(payload.inventory_opening);
    const equipmentOpening = toNumber_(payload.equipment_opening);
    const prepaidOpening = toNumber_(payload.prepaid_opening);
    const liabilityOpening = toNumber_(payload.liability_opening);
    const note = safeString_(payload.note || '').trim();
    const nums = [cashOpening, bankOpening, qrisOpening, inventoryOpening, equipmentOpening, prepaidOpening, liabilityOpening];
    if (nums.some(function (n) { return n < 0; })) return fail_('Nilai modal awal tidak boleh minus.');
    if (note.length > 250) return fail_('Catatan modal awal maksimal 250 karakter.');

    const totalAssets = cashOpening + bankOpening + qrisOpening + inventoryOpening + equipmentOpening + prepaidOpening;
    const ownerCapital = totalAssets - liabilityOpening;

    updateFirstMatch_(SHEETS.OPENING_BALANCES.name, 'opening_id', openingId, {
      date: date,
      cash_opening: cashOpening,
      bank_opening: bankOpening,
      qris_opening: qrisOpening,
      inventory_opening: inventoryOpening,
      equipment_opening: equipmentOpening,
      prepaid_opening: prepaidOpening,
      liability_opening: liabilityOpening,
      owner_capital: ownerCapital,
      note: note,
      status: 'CORRECTED',
      correction_reason: reason,
      corrected_by: session.username,
      corrected_at: now_(),
      updated_at: now_(),
    });

    writeActivityLog_({
      user_id: session.user_id,
      username: session.username,
      role: session.role,
      module: 'Accounting',
      action: 'CORRECT_OPENING_BALANCE',
      detail: 'Admin mengoreksi modal awal ' + openingId + ' menjadi Rp ' + formatRupiah_(ownerCapital) + '. Alasan: ' + reason,
    });

    const filters = normalizeDashboardFilter_(payload.filters || {});
    const accounting = buildAccountingSummary_(filters);
    try {
      firebasePut_('/accounting/summary', accounting);
      firebasePut_('/accounting/opening_balances', getRowsAsObjects_(SHEETS.OPENING_BALANCES.name));
    } catch (err) {}

    return ok_({
      message: 'Modal awal berhasil dikoreksi.',
      accounting: accounting,
    });
  } catch (err) {
    return fail_('Gagal mengoreksi modal awal: ' + err.message, err);
  } finally {
    lock.releaseLock();
  }
}

function buildExpensesData_(filters) {
  const range = getDateRangeFromFilter_(filters || {});
  const categoryFilter = safeString_((filters || {}).category || 'ALL');
  let rows = getActiveExpenses_(range);

  if (categoryFilter && categoryFilter !== 'ALL') {
    rows = rows.filter(function (e) { return String(e.category || '') === categoryFilter; });
  }

  rows = rows.sort(function (a, b) { return String(b.date_time || b.created_at).localeCompare(String(a.date_time || a.created_at)); });

  const total = rows.reduce(function (sum, e) { return sum + toNumber_(e.amount); }, 0);
  const byCategory = groupExpensesByCategory_(rows);

  return {
    period_label: range.label,
    filter_type: (filters || {}).type,
    start_date: range.start,
    end_date: range.end,
    category: categoryFilter,
    total_pengeluaran: roundCurrency_(total),
    expense_count: rows.length,
    by_category: byCategory,
    expenses: rows.map(function (e) {
      return {
        expense_id: e.expense_id,
        date_time: e.date_time,
        category: e.category,
        amount: roundCurrency_(e.amount),
        original_amount: roundCurrency_(e.original_amount || e.amount),
        status: safeString_(e.status || 'ACTIVE'),
        source: e.source,
        description: e.description,
        material_name: e.material_name,
        qty: e.qty,
        unit: e.unit,
        stock_log_id: e.stock_log_id,
        created_by: e.created_by,
        correction_reason: e.correction_reason,
        corrected_by: e.corrected_by,
        corrected_at: e.corrected_at,
      };
    }),
  };
}
