// Sinkronisasi Google Sheets "DASHBOARD RTC" -> DailyTransaction & DigitalCollection.
// Prinsip: hanya create/update berdasarkan kunci idempotensi (source_key).
// Tidak pernah menghapus apa pun agar data historis selalu terjaga.
// Baris yang gagal validasi dilewati dan dicatat pada log, tidak ditulis.

const SPREADSHEET_ID = '1aHNH-_SoW4QEJ7orYCxRk0GXX0E4A1zSAS309ltr9fo';

// ---- Lembar bulanan "DASHBOARD PENGHIMPUNAN" (JAN 2026, ...): TGL + pasangan kolom RP/TX per rekening ----
const MONTH_NUM = {
  JAN: 1, JANUARI: 1, FEB: 2, PEB: 2, FEBRUARI: 2, MAR: 3, MARET: 3, APR: 4, APRIL: 4,
  MEI: 5, JUN: 6, JUNI: 6, JUL: 7, JULI: 7, AGU: 8, AGUSTUS: 8, SEP: 9, SEPTEMBER: 9,
  OKT: 10, OKTOBER: 10, NOV: 11, NOVEMBER: 11, DES: 12, DESEMBER: 12,
};

const norm = (v) => String(v == null ? '' : v).toLowerCase().trim();

// Mengembalikan { records } bila sheet cocok format dasbor bulanan, null bila bukan
function parseDashboardSheet(name, values, errors) {
  const m = norm(name).match(/^([a-z]+)\s*20(\d{2})$/);
  if (!m) return null;
  const monthNum = MONTH_NUM[m[1].toUpperCase()];
  if (!monthNum) return null;
  const year = `20${m[2]}`;

  const headerIdx = values.findIndex((row) => row && norm(row[0]) === 'tgl');
  if (headerIdx === -1) {
    errors.push(`[${name}] baris header TGL tidak ditemukan`);
    return { records: [] };
  }
  const headerRow = values[headerIdx];
  const labelRow = values[headerIdx + 1] || [];

  // Rekening = pasangan kolom RP/TX: label di header, "" di kolom berikutnya, "RP" di baris label
  const banks = [];
  for (let i = 1; i < headerRow.length - 1; i++) {
    const label = String(headerRow[i] ?? '').trim();
    const nextLabel = norm(headerRow[i + 1]);
    if (!label || nextLabel !== '') continue;
    if (norm(labelRow[i]) !== 'rp') continue;
    // Lewati kolom total (JUMLAH/TOTAL/GRAND TOTAL) — bukan rekening
    const clean = label.replace(/\(.*?\)/, '').trim();
    if (/^(jumlah|total|grand total|total semua rekening)$/.test(norm(clean))) continue;
    banks.push({ col: i, label: clean });
  }
  if (!banks.length) {
    errors.push(`[${name}] tidak ada kolom rekening RP/TX terdeteksi`);
    return { records: [] };
  }

  const records = [];
  let dayRows = 0;
  let started = false;
  for (let r = headerIdx + 2; r < values.length; r++) {
    const row = values[r];
    const first = row ? row[0] : null;
    // Baris total (kolom TGL kosong) menandai akhir tabel harian; bagian di bawahnya bukan data penghimpunan
    if (started && (first == null || String(first).trim() === '')) break;
    const day = Number(first);
    if (!Number.isInteger(day) || day < 1 || day > 31) continue;
    started = true;
    dayRows++;
    const mm = String(monthNum).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    for (const b of banks) {
      const rp = row[b.col];
      if (typeof rp !== 'number' || !isFinite(rp)) continue; // kosong = tidak ada transaksi
      const rec = {
        source_key: `${SPREADSHEET_ID}|${name}|${year}-${mm}-${dd}|${canonicalAccount(b.label)}`,
        account: canonicalAccount(b.label),
        date: `${year}-${mm}-${dd}`,
        collection_amount: rp,
      };
      const tx = row[b.col + 1];
      if (typeof tx === 'number' && isFinite(tx) && tx >= 0) rec.transaction_count = Math.round(tx);
      records.push(rec);
    }
  }
  return { records, dayRows, bankCount: banks.length };
}

// ---- Lembar BYOND: rekap bulanan penghimpunan digital per sumber ----
function byondCategory(source) {
  const s = norm(source);
  if (s.includes('zakat')) return { category: 'zakat', theme: 'Zakat' };
  if (s.includes('rutin')) return { category: 'infak', theme: 'Infaq Rutin' };
  if (s.includes('infaq') || s.includes('infak')) return { category: 'infak', theme: 'Infak' };
  if (s.includes('tematik')) return { category: 'lainnya', theme: 'Donasi Tematik' };
  return { category: 'lainnya', theme: source.slice(0, 60) };
}

// Hanya tabel pertama (rekap penghimpunan); tabel perbandingan di bawahnya diabaikan
function parseByondSheet(values, errors) {
  const headerIdx = values.findIndex((row) => row && norm(row[0]) === 'sumber' && norm(row[1]) === 'akumulasi');
  if (headerIdx === -1) {
    errors.push('[BYOND] header SUMBER/AKUMULASI tidak ditemukan');
    return { records: [] };
  }
  const yearRow = values[headerIdx];
  const monthRow = values[headerIdx + 1] || [];
  const cols = [];
  let currentYear = null;
  for (let i = 2; i < monthRow.length; i++) {
    const yearLabel = norm(yearRow[i]).match(/^tahun\s*20(\d{2})/);
    if (yearLabel) currentYear = `20${yearLabel[1]}`;
    const monthNum = MONTH_NUM[norm(monthRow[i]).toUpperCase()];
    if (monthNum && currentYear) cols.push({ col: i, year: currentYear, month: monthNum });
  }
  const records = [];
  for (let r = headerIdx + 2; r < values.length; r++) {
    const row = values[r];
    const source = String((row ? row[0] : '') ?? '').trim();
    if (!source) break; // baris total (JUMLAH) menandai akhir tabel rekap
    const cat = byondCategory(source);
    for (const c of cols) {
      const v = row[c.col];
      if (typeof v !== 'number' || !isFinite(v) || v < 0) continue;
      const ym = `${c.year}-${String(c.month).padStart(2, '0')}`;
      records.push({
        source_key: `${SPREADSHEET_ID}|BYOND|${ym}|byond|${cat.category}`,
        channel: 'byond',
        channel_name: 'BYOND',
        date: `${ym}-01`,
        category: cat.category,
        theme: cat.theme,
        amount: v,
      });
    }
  }
  if (!cols.length) errors.push('[BYOND] kolom bulan/tahun tidak terdeteksi');
  return { records };
}

// ---- Lembar REKAP TAHUNAN: total bulanan per tahun (hanya tahun tanpa detail harian) ----
function parseRekapTahunan(values, errors) {
  const headerIdx = values.findIndex((row) => row && norm(row[0]) === 'bulan');
  if (headerIdx === -1) {
    errors.push('[REKAP TAHUNAN] header BULAN tidak ditemukan');
    return { records: [] };
  }
  const header = values[headerIdx];
  const yearCols = [];
  for (let i = 1; i < header.length; i++) {
    const yl = norm(header[i]).match(/^tahun\s*20(\d{2})$/);
    // Hanya tahun lampau; tahun berjalan sudah tercakup detail harian (hindari hitung ganda)
    if (yl && Number(yl[1]) < 26) yearCols.push({ col: i, year: `20${yl[1]}` });
  }
  if (!yearCols.length) {
    errors.push('[REKAP TAHUNAN] kolom tahun lampau tidak terdeteksi');
    return { records: [] };
  }
  const records = [];
  for (let r = headerIdx + 1; r < values.length; r++) {
    const row = values[r];
    const label = norm(row ? row[0] : '');
    if (!label || label === 'jumlah') break; // akhir tabel pertama; tabel TARGET di bawahnya diabaikan
    const monthNum = MONTH_NUM[label.toUpperCase()];
    if (!monthNum) continue;
    for (const c of yearCols) {
      const v = row[c.col];
      if (typeof v !== 'number' || !isFinite(v) || v < 0) continue;
      const ym = `${c.year}-${String(monthNum).padStart(2, '0')}`;
      records.push({
        source_key: `${SPREADSHEET_ID}|REKAP TAHUNAN|${ym}|Total Semua Rekening`,
        account: 'Total Semua Rekening',
        date: `${ym}-01`,
        collection_amount: v,
      });
    }
  }
  return { records };
}

// ---- Deteksi umum untuk sheet lain (keyword header) ----
const DATE_KEYS = ['tanggal', 'date', 'tgl'];
const ACCOUNT_KEYS = ['rekening', 'account', 'bank'];
const AMOUNT_KEYS = ['penghimpunan', 'nominal', 'amount', 'jumlah dana', 'dana masuk'];
const COUNT_KEYS = ['jumlah transaksi', 'jml transaksi', 'transaksi', 'trx'];
const NOTES_KEYS = ['catatan', 'keterangan', 'notes'];
const CHANNEL_KEYS = ['kanal', 'channel'];
const CHANNEL_NAME_KEYS = ['platform', 'nama platform', 'marketplace'];
const CATEGORY_KEYS = ['kategori', 'category'];
const THEME_KEYS = ['campaign', 'tema', 'nama program', 'program', 'nama kampanye'];

const DT_SPEC = { date: DATE_KEYS, account: ACCOUNT_KEYS, amount: AMOUNT_KEYS, count: COUNT_KEYS, notes: NOTES_KEYS };
const DC_SPEC = {
  date: DATE_KEYS, channel: CHANNEL_KEYS, channel_name: CHANNEL_NAME_KEYS,
  category: CATEGORY_KEYS, theme: THEME_KEYS, amount: AMOUNT_KEYS, count: COUNT_KEYS, notes: NOTES_KEYS,
};

function matchField(header, keys) {
  const n = norm(header);
  if (!n) return false;
  return keys.some((k) => n === k || n.includes(k));
}

function mapHeaders(headerRow, specs) {
  const cols = {};
  (headerRow || []).forEach((h, i) => {
    for (const [field, keys] of Object.entries(specs)) {
      if (cols[field] === undefined && matchField(h, keys)) {
        cols[field] = i;
        break;
      }
    }
  });
  return cols;
}

function classify(cols) {
  const targets = [];
  if (cols.date !== undefined && cols.amount !== undefined && cols.account !== undefined) targets.push('DT');
  if (cols.date !== undefined && cols.amount !== undefined && (cols.channel !== undefined || cols.channel_name !== undefined)) targets.push('DC');
  return targets;
}

// Tanggal: serial Google Sheets, ISO, atau dd/mm/yyyy (default Indonesia bila ambigu)
function parseDate(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number' && isFinite(v)) {
    const ms = Math.round((v - 25569) * 86400000);
    if (ms <= 0) return null;
    return new Date(ms).toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (m) {
    const a = +m[1];
    const b = +m[2];
    let y = +m[3];
    if (y < 100) y += 2000;
    let day, mon;
    if (a > 12 && b <= 12) { day = a; mon = b; } else if (b > 12 && a <= 12) { day = b; mon = a; } else { day = a; mon = b; }
    if (mon < 1 || mon > 12 || day < 1 || day > 31) return null;
    return `${y}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return null;
}

// Nominal: terima angka murni maupun teks berformat "Rp 1.234.567" / "1,234,567.89"
function parseAmount(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).trim().replace(/^rp\.?\s*/i, '').replace(/\s|,/g, '');
  if (!s) return null;
  if (s.includes(',') && !s.includes('.')) {
    s = /,\d{3}(\D|$)/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  }
  const n = Number(s);
  return isFinite(n) ? n : null;
}

function normalizeChannel(raw) {
  const s = norm(raw);
  if (!s) return 'lainnya';
  if (s.includes('kitabisa')) return 'kitabisa';
  if (s.includes('byond')) return 'byond';
  if (s.includes('sedekah online')) return 'sedekah_online';
  if (s.includes('crowdfunding') || s.includes('benihbaik') || s.includes('benih baik')) return 'crowdfunding';
  if (s.includes('marketplace') || s.includes('shopee') || s.includes('tokopedia') || s.includes('tiket')) return 'marketplace';
  if (s.includes('bank') || s.includes('mbanking') || s.includes('m-banking') || s.includes('mobile banking')) return 'bank_mbanking';
  return 'lainnya';
}

function normalizeCategory(raw) {
  const s = norm(raw);
  if (s.includes('zakat')) return 'zakat';
  if (s.includes('infak') || s.includes('infaq')) return 'infak';
  if (s.includes('sedekah')) return 'sedekah';
  return 'lainnya';
}

const cell = (row, i) => (i === undefined ? undefined : (row || [])[i]);

// Label rekening pada Sheets dipetakan ke nama Rekening yang terdaftar di aplikasi,
// agar dashboard (yang mengelompokkan berdasarkan daftar Rekening) tidak kehilangan angka.
const ACCOUNT_ALIASES: Record<string, string> = {
  'GSI 3004002627': 'BSI GSI ',
  'BANK MEGA SYARIAH': 'MEGA SYARIAH',
  'BSI MALANG 3': 'BSI MALANG 3 (SPP)',
  'BSI 2 MLG': 'BSI MALANG 2',
  'CIMB': 'CIMB NIAGA SYARIAH',
  'BRI MALANG': 'BRI MALANG ',
  'BSI MALANG 1': 'BSI MALANG 1 ',
};
function canonicalAccount(raw: unknown): string {
  const label = String(raw ?? '').trim();
  if (!label) return 'Tidak Diketahui';
  return ACCOUNT_ALIASES[label.toUpperCase()] || label;
}

function buildDt(row, cols, rowNum, sheetName, errors) {
  const date = parseDate(cell(row, cols.date));
  if (!date) { errors.push(`[${sheetName}] baris ${rowNum}: tanggal tidak valid`); return null; }
  const amount = parseAmount(cell(row, cols.amount));
  if (amount === null || amount < 0) { errors.push(`[${sheetName}] baris ${rowNum}: nominal penghimpunan tidak valid`); return null; }
  const account = canonicalAccount(cell(row, cols.account));
  const rec = {
    source_key: `${SPREADSHEET_ID}|${sheetName}|${date}|${account}`,
    account,
    date,
    collection_amount: amount,
  };
  const count = parseAmount(cell(row, cols.count));
  if (count !== null && count >= 0) rec.transaction_count = Math.round(count);
  const notesRaw = cell(row, cols.notes);
  if (notesRaw != null && String(notesRaw).trim()) rec.notes = String(notesRaw).trim().slice(0, 500);
  return rec;
}

function buildDc(row, cols, rowNum, sheetName, errors) {
  const date = parseDate(cell(row, cols.date));
  if (!date) { errors.push(`[${sheetName}] baris ${rowNum}: tanggal tidak valid`); return null; }
  const amount = parseAmount(cell(row, cols.amount));
  if (amount === null || amount < 0) { errors.push(`[${sheetName}] baris ${rowNum}: nominal penghimpunan tidak valid`); return null; }
  const channelRaw = String(cell(row, cols.channel) ?? '').trim();
  const channelNameRaw = String(cell(row, cols.channel_name) ?? '').trim();
  const channel = normalizeChannel(channelRaw || channelNameRaw);
  const rec = {
    source_key: `${SPREADSHEET_ID}|${sheetName}|${date}|${channel}|${norm(channelNameRaw || channelRaw)}`,
    channel,
    date,
    amount,
  };
  const channelName = channelNameRaw || (channel === 'lainnya' && channelRaw ? channelRaw : '');
  if (channelName) rec.channel_name = channelName.slice(0, 120);
  const categoryRaw = String(cell(row, cols.category) ?? '').trim();
  if (categoryRaw) rec.category = normalizeCategory(categoryRaw);
  const themeRaw = String(cell(row, cols.theme) ?? '').trim();
  if (themeRaw) rec.theme = themeRaw.slice(0, 200);
  const count = parseAmount(cell(row, cols.count));
  if (count !== null && count >= 0) rec.transaction_count = Math.round(count);
  const notesRaw = cell(row, cols.notes);
  if (notesRaw != null && String(notesRaw).trim()) rec.notes = String(notesRaw).trim().slice(0, 500);
  return rec;
}

function dedupeByKey(records) {
  const map = new Map();
  for (const r of records) map.set(r.source_key, r);
  return Array.from(map.values());
}

export async function runSync({ base44, trigger = 'manual' }) {
  const started = Date.now();
  const svc = base44.asServiceRole;
  const errors = [];
  let created = 0;
  let updated = 0;
  let skipped = 0;

  const finish = async (status, message) => {
    const log = await svc.entities.SyncLog.create({
      trigger,
      status,
      spreadsheet_id: SPREADSHEET_ID,
      records_created: created,
      records_updated: updated,
      records_skipped: skipped,
      duration_ms: Date.now() - started,
      message: message.slice(0, 500),
      errors: errors.length ? errors.slice(0, 20).join('\n').slice(0, 2000) : '',
    });
    return { status, message: message.slice(0, 500), created, updated, skipped, errors: errors.slice(0, 20), log };
  };

  try {
    const conn = await svc.connectors.getConnection('googlesheets');
    const token = conn.accessToken;
    const authHeaders = { Authorization: `Bearer ${token}` };

    const metaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}?fields=properties.title,sheets.properties.title`,
      { headers: authHeaders, signal: AbortSignal.timeout(15000) }
    );
    if (!metaRes.ok) {
      const errBody = await metaRes.json().catch(() => null);
      return finish('gagal', `Spreadsheet belum bisa dibaca: ${errBody?.error?.message || `HTTP ${metaRes.status}`}`);
    }
    const meta = await metaRes.json();
    const sheetNames = (meta.sheets || []).map((s) => s.properties?.title).filter(Boolean);

    const sheetsData = [];
    for (let i = 0; i < sheetNames.length; i += 6) {
      const batch = sheetNames.slice(i, i + 6);
      const settled = await Promise.allSettled(
        batch.map((name) =>
          fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(name)}?valueRenderOption=UNFORMATTED_VALUE`,
            { headers: authHeaders, signal: AbortSignal.timeout(20000) }
          )
        )
      );
      settled.forEach((res, idx) => {
        const name = batch[idx];
        if (res.status === 'fulfilled' && res.value.ok) {
          sheetsData.push({ name, values: null, promise: res.value });
        } else {
          sheetsData.push({ name, values: null, error: res.status === 'rejected' ? 'timeout/gagal fetch' : `HTTP ${res.value.status}` });
        }
      });
    }
    for (const item of sheetsData) {
      if (item.promise) {
        try {
          const body = await item.promise.json();
          item.values = body.values || [];
        } catch {
          item.values = null;
          item.error = 'Respons tidak valid';
        }
        delete item.promise;
      }
    }

    const dtRecords = [];
    const dcRecords = [];
    const summary = [];

    for (const { name, values, error } of sheetsData) {
      if (error) { errors.push(`[${name}] sheet gagal dibaca: ${error}`); continue; }
      if (!values || values.length < 2) continue;

      // 0) Lembar BYOND: rekap bulanan penghimpunan digital
      if (norm(name) === 'byond') {
        const byond = parseByondSheet(values, errors);
        if (byond.records.length) {
          dcRecords.push(...byond.records);
          summary.push(`Sheet "BYOND": penghimpunan digital bulanan (${byond.records.length} catatan)`);
        }
        continue;
      }

      // 0b) Lembar REKAP TAHUNAN: riwayat bulanan 2022-2025 (agregat semua rekening)
      if (norm(name) === 'rekap tahunan') {
        const rekap = parseRekapTahunan(values, errors);
        if (rekap.records.length) {
          dtRecords.push(...rekap.records);
          summary.push(`Sheet "REKAP TAHUNAN": riwayat bulanan (${rekap.records.length} catatan)`);
        }
        continue;
      }

      // 1) Format dasbor bulanan (TGL + kolom RP/TX per rekening)
      const dashboard = parseDashboardSheet(name, values, errors);
      if (dashboard) {
        if (dashboard.records.length) {
          dtRecords.push(...dashboard.records);
          summary.push(`Sheet "${name}": penghimpunan ${dashboard.bankCount} rekening (${dashboard.dayRows} hari, ${dashboard.records.length} catatan)`);
        }
        continue;
      }

      // 2) Sheet berheader standar
      const cols = mapHeaders(values[0], { ...DT_SPEC, ...DC_SPEC });
      const targets = classify(cols);
      if (!targets.length) continue;
      let rows = 0;
      for (let r = 1; r < values.length; r++) {
        const row = values[r];
        if (!row || !row.some((c) => c !== '' && c != null)) continue;
        rows++;
        if (targets.includes('DT')) {
          const rec = buildDt(row, cols, r + 1, name, errors);
          if (rec) dtRecords.push(rec); else skipped++;
        }
        if (targets.includes('DC')) {
          const rec = buildDc(row, cols, r + 1, name, errors);
          if (rec) dcRecords.push(rec); else skipped++;
        }
      }
      summary.push(`Sheet "${name}": ${targets.map((t) => (t === 'DT' ? 'penghimpunan' : 'digital')).join(' + ')} (${rows} baris)`);
    }

    // Penghimpunan BYOND dihitung terpisah pada modul Penghimpunan Digital,
    // jadi tidak diikutkan sebagai bagian dari Total Penghimpunan (rekap bulanan seluruh rekening)
    const byondByMonth: Record<string, number> = {};
    for (const rec of dedupeByKey(dcRecords)) {
      if (rec.channel === 'byond') byondByMonth[rec.date] = (byondByMonth[rec.date] || 0) + rec.amount;
    }
    for (const rec of dtRecords) {
      const byond = byondByMonth[rec.date];
      if (rec.account === 'Total Semua Rekening' && byond) {
        rec.collection_amount = Math.max(0, rec.collection_amount - byond);
      }
    }

    // Proteksi data historis: hanya create/update berdasarkan source_key, tanpa delete
    const upsertTo = async (entity, records) => {
      const uniq = dedupeByKey(records);
      for (let i = 0; i < uniq.length; i += 400) {
        const res = await entity.upsert(uniq.slice(i, i + 400), { key: 'source_key' });
        created += res.created || 0;
        updated += res.updated || 0;
      }
    };
    await upsertTo(svc.entities.DailyTransaction, dedupeByKey(dtRecords));
    await upsertTo(svc.entities.DigitalCollection, dedupeByKey(dcRecords));

    let status = 'sukses';
    if (errors.length) status = 'sebagian';
    let message = `Sinkronisasi selesai: ${created} catatan baru, ${updated} diperbarui, ${skipped} baris dilewati.`;
    if (summary.length) message += ` ${summary.join('; ')}`;
    if (!summary.length) message += ' Tidak ada sheet dengan struktur yang dikenali.';
    return finish(status, message);
  } catch (e) {
    errors.push(e.message || String(e));
    return finish('gagal', `Kesalahan sinkronisasi: ${e.message || e}`);
  }
}