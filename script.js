/* =========================================================
   2026 FGR-RPTAS 區域房型分析系統 — 核心運算與視覺化引擎 (script.js)
   純淨通用版：含區域範疇設定、全住宅房型供給統計、同案同房型智慧消歧與檢核報表內嵌預覽
   ========================================================= */

// ---------------------------------------------------------
// 1. 系統常數、配色與全域狀態
// ---------------------------------------------------------
const PROJECT_COLORS = [
  "#2E6F40", "#2563EB", "#D97706", "#7C3AED",
  "#DC2626", "#0891B2", "#B45309", "#4F46E5"
];

const CITY_LIMIT_MAP = {
  "台北市": 7000,
  "新北市": 6000,
  "桃園市": 4000,
  "台中市": 4000,
  "台南市": 4000,
  "高雄市": 4000,
  "其他縣市": 4000
};

const ROOM_SORT_ORDER = ["1房", "1+1房", "2房", "2+1房", "3房", "3+1房", "4房", "非住宅/店面", "其他"];

const QUADRANT_META = {
  Q1: {
    name: "第一象限：標竿熱銷區",
    short: "標竿熱銷",
    color: "#10B981",
    bg: "rgba(16, 185, 129, 0.08)",
    badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-300",
    advice: "產品力與總價帶精準命中剛需甜蜜點。可作為同區新案產品規畫參考，定價具備 5%~10% 工學溢價測試空間。"
  },
  Q2: {
    name: "第二象限：價格抗性區",
    short: "價格抗性",
    color: "#3B82F6",
    bg: "rgba(59, 130, 246, 0.08)",
    badgeClass: "bg-blue-100 text-blue-800 border border-blue-300",
    advice: "室內工學達標無須大改格局，主因為總價或單價觸及買盤天花板。建議導入低首付、工程期彈性付款或贈送家電降低門檻。"
  },
  Q3: {
    name: "第三象限：結構硬傷區",
    short: "結構硬傷",
    color: "#EF4444",
    bg: "rgba(239, 68, 68, 0.08)",
    badgeClass: "bg-rose-100 text-rose-800 border border-rose-300",
    advice: "空間未達動態及格線且去化遲緩（常見暗廳、衛浴或臥室觸發分數歸零）。產品定位階段應直接退件重劃，既有庫存需搭配實質讓利。"
  },
  Q4: {
    name: "第四象限：總價破盤區",
    short: "總價破盤",
    color: "#F59E0B",
    bg: "rgba(245, 158, 11, 0.09)",
    badgeClass: "bg-amber-100 text-amber-800 border border-amber-300",
    advice: "以極低總價門檻掩蓋空間瑕疵換取高去化動能。反映買方對上車總價高度敏感，需持續監控成屋解約率與尾盤接受度。"
  }
};

const state = {
  rawRows: [],
  nextId: 1,
  // Region metadata
  regionCity: "台北市",
  regionDistrict: "",
  regionCircle: "",
  regionDate: "",
  // Stage 1 & filters
  cityLimit: 7000,
  priceBasis: "withParkingFirst",
  segment: "A",
  selectedRooms: new Set(),
  selectedProjects: new Set(),
  excludeCancel: true,
  excludeMerged: false,
  isolateOutliers: true,
  showOutliers: false,
  showRecBand: true,
  xMetric: "speed",
  xBenchMode: "mean",
  colorMode: "quadrant",
  labelMode: "projectRoom",
  zoomMode: "auto",
  quadFilter: "ALL",
  sortKey: "achieveRate",
  sortAsc: false,
  selectedUnitId: null,
  chartInstance: null,
  lastComputed: null,
  // In-memory Blob URLs or Cloud Drive links for check reports (.pdf / images)
  reportFiles: [],
  nextReportId: 1,
  // Cloud Snapshot & View Mode state
  currentSnapshotId: null,
  currentSnapshotTitle: "",
  currentSnapshotSavedAt: "",
  isViewMode: false
};

// 可選：若您希望分享網址更精簡，可於部署完成後將個人 GAS Web App 網址貼於此處（管理密碼絕勿填寫於此）
const DEFAULT_CLOUD_API_URL = "";
const CLOUD_CFG_STORAGE_KEY = "fgr_rptas_cloud_cfg_v4";

// ---------------------------------------------------------
// 2. 區域標示格式化與數值清洗工具
// ---------------------------------------------------------
function getRegionSummaryText() {
  const loc = [state.regionCity, state.regionDistrict.trim()].filter(Boolean).join("");
  const circle = state.regionCircle.trim();
  const date = state.regionDate.trim();
  const parts = [];
  if (loc) parts.push(loc);
  if (circle) parts.push(circle);
  let base = parts.join(" · ");
  if (date) {
    base = base ? `${base}（基準日：${date}）` : `統計基準日：${date}`;
  }
  return base;
}

function cleanProjectNameFromFilename(filename) {
  let s = String(filename || "未命名建案").replace(/\.[^.]+$/, "");
  s = s.replace(/^\d{6,8}[\s_\-]*/g, "");
  s = s.replace(/[\s_\-]*(各房型分析表|房型分析表|各房型分析|房型分析|房型檢核報表|檢核報表|完稿版|修訂版|系統匯入版|完稿匯入版)+/g, "");
  s = s.replace(/^[\s_\-]+|[\s_\-]+$/g, "");
  return s || "未命名建案";
}

function parseMidNumber(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === "number" && Number.isFinite(val)) return val;
  const s = String(val).replace(/,/g, "").trim();
  if (!s || /^[-—–]+$/.test(s)) return null;
  const matches = s.match(/\d+(?:\.\d+)?/g);
  if (!matches || matches.length === 0) return null;
  const nums = matches.map(Number).filter(Number.isFinite);
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function parseScorePair(raw) {
  if (raw === null || raw === undefined) return { actual: null, pass: null };
  const s = String(raw).trim();
  if (!s || /^[-—–]+$/.test(s)) return { actual: null, pass: null };
  const parts = s.split("/");
  if (parts.length >= 2) {
    const a = parseFloat(parts[0].replace(/[^0-9.\-]/g, ""));
    const p = parseFloat(parts[1].replace(/[^0-9.\-]/g, ""));
    if (Number.isFinite(a) && Number.isFinite(p) && p > 0) {
      return { actual: a, pass: p };
    }
  }
  const single = parseFloat(s.replace(/[^0-9.\-]/g, ""));
  return { actual: Number.isFinite(single) ? single : null, pass: null };
}

function parseQtyCell(raw) {
  if (raw === null || raw === undefined) return { sold: null, total: null, text: "—" };
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    const m = raw.getMonth() + 1;
    const d = raw.getDate();
    return { sold: m, total: d, text: `${m}/${d}` };
  }
  const s = String(raw).trim();
  const isoMatch = s.match(/^\d{4}-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const m = parseInt(isoMatch[1], 10);
    const d = parseInt(isoMatch[2], 10);
    return { sold: m, total: d, text: `${m}/${d}` };
  }
  const slashMatch = s.match(/(\d+)\s*\/\s*(\d+)/);
  if (slashMatch) {
    const a = parseInt(slashMatch[1], 10);
    const b = parseInt(slashMatch[2], 10);
    return { sold: a, total: b, text: `${a}/${b}` };
  }
  return { sold: null, total: null, text: s || "—" };
}

function parsePercentMetric(raw, isSpeed) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    if (raw === 0) return 0;
    if (isSpeed) {
      return raw <= 1.0 ? raw * 100 : raw;
    }
    return raw <= 1.0001 ? raw * 100 : raw;
  }
  const s = String(raw).replace(/,/g, "").trim();
  if (!s || /^[-—–]+$/.test(s)) return null;
  const hasPct = s.includes("%");
  const num = parseFloat(s.replace(/[^0-9.\-]/g, ""));
  if (!Number.isFinite(num)) return null;
  if (hasPct) return num;
  if (num > 0 && num <= 1.0) return num * 100;
  return num;
}

function normalizeRoomGroup(roomStr) {
  const s = String(roomStr || "").replace(/\s+/g, "");
  if (/店面|店鋪|辦公|事務|商/.test(s)) return "非住宅/店面";
  if (/3\+1房/.test(s)) return "3+1房";
  if (/2\+1房/.test(s)) return "2+1房";
  if (/1\+1房/.test(s)) return "1+1房";
  if (/4房|四房/.test(s)) return "4房";
  if (/3房|三房/.test(s)) return "3房";
  if (/2房|二房|兩房/.test(s)) return "2房";
  if (/1房|一房|套房/.test(s)) return "1房";
  return s || "其他";
}

function sortRoomGroups(roomList) {
  return [...roomList].sort((a, b) => {
    const ia = ROOM_SORT_ORDER.indexOf(a);
    const ib = ROOM_SORT_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, "zh-TW");
  });
}

function shortenProjectName(name) {
  let s = String(name || "").trim();
  if (s.includes("-")) {
    const suffix = s.split("-").pop().trim();
    if (suffix.length >= 2 && suffix.length <= 6) return suffix;
  }
  if (s.length > 5) return s.slice(0, 5);
  return s;
}

function extractShortUnitCode(unitStr, floorStr) {
  const u = String(unitStr || "").trim();
  const f = String(floorStr || "").trim();
  const paren = u.match(/[（(]([^）)]+)[）)]/);
  let code = paren ? paren[1] : u;
  code = code.replace(/含\d+[-～~]\d+F[^）)]*/g, "");
  code = code.replace(/標準|戶/g, "").replace(/[、，,]/g, "/").replace(/\s+/g, "").trim();
  code = code.replace(/^\/+|\/+$/g, "");
  if (code.length > 8) code = code.slice(0, 8);
  const floorHint = (f.match(/\d+F/) || [""])[0];
  return { code: code || u.slice(0, 6), floorHint };
}

// ---------------------------------------------------------
// 3. 嚴格表頭優先序對應（先鎖定備註欄避免欄位覆蓋）
// ---------------------------------------------------------
function mapHeadersStrict(headers) {
  const norm = headers.map(h => String(h || "").replace(/[\r\n\s]+/g, ""));
  const used = new Set();
  const findCol = (patterns) => {
    for (const pat of patterns) {
      const idx = norm.findIndex((h, i) => !used.has(i) && pat.test(h));
      if (idx !== -1) {
        used.add(idx);
        return idx;
      }
    }
    return -1;
  };

  const note = findCol([/備註/, /說明/, /銷售狀態/]);
  const project = findCol([/^建案名稱$/, /建案/, /案名/]);
  const unit = findCol([/^戶型$/, /戶型/, /戶別/]);
  const floor = findCol([/樓層/, /戶號/]);
  const area = findCol([/建物面積/, /扣.*車.*面積/, /面積/, /坪數/]);
  const room = findCol([/^房型$/, /房型格局/, /格局/]);
  const unitPrice = findCol([/成交單價/, /成交均價/, /純單價/, /單價/]);
  const totalWithPark = findCol([/含車位.*總價/, /含車.*總價/]);
  const totalPrice = findCol([/總價區間/, /純.*總價/, /總價/]);
  const score = findCol([/房型分數/, /檢核分數/, /分數/]);
  const qty = findCol([/房型數量/, /已售.*戶數/, /戶數.*已售/]);
  const rate = findCol([/^去化率$/, /去化率/]);
  const monthlyUnits = findCol([/實質月銷速/, /月銷速/]);
  const months = findCol([/銷售月數/, /銷售期/]);
  const speed = findCol([/去化速度/]);
  const share = findCol([/房型占比/, /占比/]);
  const ratio = findCol([/戶數\/總戶數/]);

  return {
    project, unit, floor, area, room, unitPrice, totalWithPark,
    totalPrice, score, qty, rate, monthlyUnits, months, speed, share, ratio, note
  };
}

// ---------------------------------------------------------
// 4. 結構化單筆紀錄建置與稽核判定
// ---------------------------------------------------------
function buildRecord(raw) {
  const unit = String(raw.unit || "").trim();
  const floor = String(raw.floor || "—").trim();
  const room = String(raw.room || "").trim();
  const note = String(raw.note || "").trim();
  const project = String(raw.project || "未命名建案").trim();

  const scoreParsed = parseScorePair(raw.scoreStr);
  const qtyParsed = parseQtyCell(raw.qtyStr);
  const areaMid = parseMidNumber(raw.area);
  const unitPrice = parseMidNumber(raw.unitPrice);
  const pureTotalMid = parseMidNumber(raw.totalPrice);
  const withParkMid = parseMidNumber(raw.totalWithPark);

  let rate = parsePercentMetric(raw.rate, false);
  if (rate === null && qtyParsed.sold !== null && qtyParsed.total > 0) {
    rate = (qtyParsed.sold / qtyParsed.total) * 100;
  }

  const months = parseMidNumber(raw.months);
  let monthlyUnits = parseMidNumber(raw.monthlyUnits);
  if (monthlyUnits === null && qtyParsed.sold !== null && months > 0) {
    monthlyUnits = qtyParsed.sold / months;
  }

  let speed = parsePercentMetric(raw.speed, true);
  if (speed === null && rate !== null && months > 0) {
    speed = rate / months;
  }

  const share = parsePercentMetric(raw.share, false);
  const roomGroup = normalizeRoomGroup(room);

  const isPureCancelled = (/解約/.test(unit)) || (qtyParsed.sold === 0 && /全部解約/.test(unit));
  const isMergedUnit = /合併/.test(unit) || /合併/.test(room);
  const isOutlierUnit = /露臺|露台|頂樓|一樓|1F|特殊|毛胚/.test(unit)
    || /^1F$/i.test(floor)
    || (speed !== null && speed >= 50)
    || (roomGroup === "非住宅/店面");

  const achieveRate = (scoreParsed.actual !== null && scoreParsed.pass !== null && scoreParsed.pass > 0)
    ? (scoreParsed.actual / scoreParsed.pass) * 100
    : null;

  return {
    id: state.nextId++,
    project,
    unit,
    floor,
    areaRaw: String(raw.area || "—").trim(),
    areaMid,
    room,
    roomGroup,
    unitPrice,
    totalPriceRaw: String(raw.totalPrice || "—").trim(),
    pureTotalMid,
    withParkMid,
    scoreStr: String(raw.scoreStr || "—").trim(),
    actualScore: scoreParsed.actual,
    passScore: scoreParsed.pass,
    achieveRate,
    qtyStr: qtyParsed.text,
    soldCount: qtyParsed.sold,
    totalCount: qtyParsed.total,
    rate: rate !== null ? rate : 0,
    monthlyUnits: monthlyUnits !== null ? monthlyUnits : 0,
    months,
    speed: speed !== null ? speed : 0,
    share,
    ratioStr: String(raw.ratioStr || "—").trim(),
    note,
    isPureCancelled,
    isMergedUnit,
    isOutlierUnit,
    matchedReportId: null,
    manualReportId: null
  };
}

function ingestTableMatrix(rows2d, defaultProjectName) {
  if (!rows2d || rows2d.length < 2) return 0;
  let headerIdx = 0;
  for (let i = 0; i < Math.min(5, rows2d.length); i++) {
    const joined = (rows2d[i] || []).join("");
    if (/戶型|房型|總價|去化/.test(joined)) {
      headerIdx = i;
      break;
    }
  }
  const colMap = mapHeadersStrict(rows2d[headerIdx] || []);
  let added = 0;

  for (let r = headerIdx + 1; r < rows2d.length; r++) {
    const row = rows2d[r];
    if (!row || row.every(v => v === null || v === undefined || String(v).trim() === "")) continue;

    const unitVal = colMap.unit !== -1 ? String(row[colMap.unit] ?? "").trim() : "";
    if (!unitVal || /總計|合計|小計/.test(unitVal)) continue;

    const projVal = (colMap.project !== -1 && row[colMap.project])
      ? String(row[colMap.project]).trim()
      : defaultProjectName;

    const rec = buildRecord({
      project: projVal,
      unit: unitVal,
      floor: colMap.floor !== -1 ? row[colMap.floor] : "—",
      area: colMap.area !== -1 ? row[colMap.area] : "—",
      room: colMap.room !== -1 ? row[colMap.room] : "—",
      unitPrice: colMap.unitPrice !== -1 ? row[colMap.unitPrice] : null,
      totalWithPark: colMap.totalWithPark !== -1 ? row[colMap.totalWithPark] : null,
      totalPrice: colMap.totalPrice !== -1 ? row[colMap.totalPrice] : "—",
      scoreStr: colMap.score !== -1 ? row[colMap.score] : "—",
      qtyStr: colMap.qty !== -1 ? row[colMap.qty] : "—",
      rate: colMap.rate !== -1 ? row[colMap.rate] : null,
      monthlyUnits: colMap.monthlyUnits !== -1 ? row[colMap.monthlyUnits] : null,
      months: colMap.months !== -1 ? row[colMap.months] : null,
      speed: colMap.speed !== -1 ? row[colMap.speed] : null,
      share: colMap.share !== -1 ? row[colMap.share] : null,
      ratioStr: colMap.ratio !== -1 ? row[colMap.ratio] : "—",
      note: colMap.note !== -1 ? row[colMap.note] : ""
    });

    state.rawRows.push(rec);
    state.selectedRooms.add(rec.roomGroup);
    state.selectedProjects.add(rec.project);
    added++;
  }
  autoMatchReports();
  return added;
}

// ---------------------------------------------------------
// 5. 《房型檢核報表》PDF / 家配圖記憶體暫存與智慧配對引擎
// ---------------------------------------------------------
function extractUnitTokensForMatch(unitStr) {
  const tokens = new Set();
  const u = String(unitStr || "");
  const paren = u.match(/[（(]([^）)]+)[）)]/);
  const target = paren ? paren[1] : u;
  const cleaned = target.replace(/含\d+[-～~]\d+F[^）)]*/g, "");
  const matches = cleaned.match(/[A-Z]\d*/gi) || [];
  matches.forEach(m => tokens.add(m.toUpperCase()));
  return [...tokens];
}

function extractFloorTokensForMatch(textStr) {
  const matches = String(textStr || "").match(/\d+(?=[-～~]?\d*F)/gi) || [];
  return matches.map(m => `${m}F`);
}

function scoreReportMatch(rec, rep) {
  const fname = rep.name;
  const projFull = rec.project.trim();
  const projShort = shortenProjectName(projFull);

  let score = 0;
  if (projFull && fname.includes(projFull)) {
    score += 100;
  } else if (projShort && projShort.length >= 2 && fname.includes(projShort)) {
    score += 80;
  } else {
    return 0; // Must match project name
  }

  const unitTokens = extractUnitTokensForMatch(rec.unit);
  let unitMatched = false;
  for (let i = 0; i < unitTokens.length; i++) {
    const tok = unitTokens[i];
    // Boundary check so 'A' does not falsely match 'A1'
    const pat = new RegExp(`(?:^|[^A-Z0-9])${tok}(?:戶|[^A-Z0-9]|$)`, "i");
    if (pat.test(fname)) {
      score += (i === 0 ? 55 : 48);
      unitMatched = true;
      break;
    }
  }
  if (!unitMatched) return 0;

  // Floor tie-breaker (e.g., 18F vs 3F for same unit code A1, or 11F-A vs 4F-A)
  const repFloors = extractFloorTokensForMatch(fname);
  if (repFloors.length > 0 && rec.floor) {
    for (const fl of repFloors) {
      const num = parseInt(fl, 10);
      if (rec.floor.includes(fl)) {
        score += 30;
        break;
      }
      // Check range like 18～24F or 3～15F
      const rangeMatches = [...rec.floor.matchAll(/(\d+)\s*[-～~]\s*(\d+)\s*F/gi)];
      for (const rm of rangeMatches) {
        const lo = parseInt(rm[1], 10);
        const hi = parseInt(rm[2], 10);
        if (num >= lo && num <= hi) {
          score += 20;
          break;
        }
      }
    }
  }
  return score;
}

function autoMatchReports() {
  state.reportFiles.forEach(rep => { rep.matchedCount = 0; });

  state.rawRows.forEach(rec => {
    if (rec.manualReportId !== null) {
      const exists = state.reportFiles.find(x => x.id === rec.manualReportId);
      if (exists) {
        rec.matchedReportId = exists.id;
        exists.matchedCount++;
        return;
      } else {
        rec.manualReportId = null;
      }
    }

    let bestRep = null;
    let bestScore = 0;
    for (const rep of state.reportFiles) {
      const sc = scoreReportMatch(rec, rep);
      if (sc > bestScore) {
        bestScore = sc;
        bestRep = rep;
      }
    }
    if (bestRep && bestScore >= 120) {
      rec.matchedReportId = bestRep.id;
      bestRep.matchedCount++;
    } else {
      rec.matchedReportId = null;
    }
  });
}

function handleReportFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  files.forEach(file => {
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    const isImg = file.type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(file.name);
    if (!isPdf && !isImg) return;

    // Replace existing report with exact same filename if re-uploaded
    const existingIdx = state.reportFiles.findIndex(r => r.name === file.name);
    if (existingIdx !== -1) {
      if (state.reportFiles[existingIdx].blobUrl) URL.revokeObjectURL(state.reportFiles[existingIdx].blobUrl);
      state.reportFiles.splice(existingIdx, 1);
    }

    state.reportFiles.push({
      id: state.nextReportId++,
      name: file.name,
      isPdf,
      mimeType: file.type || (isPdf ? "application/pdf" : "image/png"),
      sizeBytes: file.size,
      sizeMB: (file.size / (1024 * 1024)).toFixed(2),
      blobUrl: URL.createObjectURL(file),
      rawFile: file,
      driveFileId: null,
      previewUrl: null,
      viewUrl: null,
      matchedCount: 0
    });
  });
  autoMatchReports();
  refreshAll();
}

function clearAllReportFiles() {
  state.reportFiles.forEach(r => { if (r.blobUrl) URL.revokeObjectURL(r.blobUrl); });
  state.reportFiles = [];
  state.rawRows.forEach(rec => {
    rec.matchedReportId = null;
    rec.manualReportId = null;
  });
  refreshAll();
}

function renderReportTags() {
  const wrap = document.getElementById("reportStatusWrap");
  const listEl = document.getElementById("reportTagList");
  if (!state.reportFiles.length) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  document.getElementById("reportTotalCount").textContent = state.reportFiles.length;
  const matchedUnits = state.rawRows.filter(r => r.matchedReportId !== null).length;
  document.getElementById("reportMatchedCount").textContent = matchedUnits;

  listEl.innerHTML = state.reportFiles.map(rep => `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border ${rep.matchedCount > 0 ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-slate-50 border-slate-300 text-slate-600"}">
      <span>${rep.isPdf ? "📄" : "🖼️"}</span>
      <span class="font-semibold truncate max-w-[200px]" title="${escapeHtml(rep.name)}">${escapeHtml(rep.name)}</span>
      <span class="opacity-75">(${rep.matchedCount > 0 ? `已配對 ${rep.matchedCount} 戶` : "待配對"})</span>
      <button type="button" class="rep-del-btn text-slate-400 hover:text-rose-600 font-bold ml-0.5" data-rep-id="${rep.id}" title="移除此報表">&times;</button>
    </span>
  `).join("");

  listEl.querySelectorAll(".rep-del-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = parseInt(btn.dataset.repId, 10);
      const idx = state.reportFiles.findIndex(x => x.id === id);
      if (idx !== -1) {
        if (state.reportFiles[idx].blobUrl) URL.revokeObjectURL(state.reportFiles[idx].blobUrl);
        state.reportFiles.splice(idx, 1);
        autoMatchReports();
        refreshAll();
      }
    });
  });
}

// ---------------------------------------------------------
// 6. 篩選、區域房型供給統計、基準線與四象限計算引擎
// ---------------------------------------------------------
function getProjectColorMap() {
  const projs = [...new Set(state.rawRows.map(r => r.project))];
  const map = {};
  projs.forEach((p, idx) => {
    map[p] = PROJECT_COLORS[idx % PROJECT_COLORS.length];
  });
  return map;
}

function calcMean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function calcMedian(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function getXValue(rec) {
  if (state.xMetric === "monthlyUnits") return rec.monthlyUnits || 0;
  if (state.xMetric === "rate") return rec.rate || 0;
  return rec.speed || 0;
}

function getXUnitLabel() {
  if (state.xMetric === "monthlyUnits") return "戶/月";
  if (state.xMetric === "rate") return "%";
  return "%/月";
}

function getXAxisTitle() {
  if (state.xMetric === "monthlyUnits") return "實質月銷速 (戶/月) — 衡量絕對去化量能";
  if (state.xMetric === "rate") return "累計去化率 (%) — 衡量庫存消化進度";
  return "月去化速度 (%/月) — 衡量市場買單意願";
}

function computeAnalysis() {
  const counts = {
    total: state.rawRows.length,
    valid: 0,
    cancelled: 0,
    outliers: 0,
    missing: 0
  };

  const auditRows = [];
  const eligibleBase = [];
  const plottedOutliers = [];

  // Option A Regional Room Supply Population:
  // All residential unit types in selected projects & selected Stage 1 segment (including unrated/unsold/merged, excluding cancelled & non-residential)
  const supplyMap = {};
  let totalSupplyUnits = 0;
  let totalSoldUnits = 0;

  for (const r of state.rawRows) {
    const judgePrice = (state.priceBasis === "withParkingFirst" && r.withParkMid !== null)
      ? r.withParkMid
      : r.pureTotalMid;
    const isCatB = judgePrice !== null && judgePrice >= state.cityLimit;
    const segLabel = isCatB ? "B" : "A";

    let status = "VALID";
    let reason = "正常納入基準線與矩陣圖";

    if (state.excludeCancel && r.isPureCancelled) {
      status = "CANCEL";
      reason = "純解約戶（依規則排除）";
      counts.cancelled++;
    } else if (state.excludeMerged && r.isMergedUnit) {
      status = "OUTLIER";
      reason = "合併戶（已勾選排除）";
      counts.outliers++;
    } else if (state.isolateOutliers && r.isOutlierUnit) {
      status = "OUTLIER";
      reason = r.achieveRate === null
        ? "露臺 / 1F / 特殊極端戶（已隔離不計基準線，且尚無評分）"
        : "露臺 / 1F / 單月爆量極端戶（已隔離不計基準線）";
      counts.outliers++;
    } else if (r.achieveRate === null) {
      status = "MISSING";
      reason = r.actualScore !== null ? "有實得分、缺少動態及格分（請補實得/及格）" : "尚未評分（缺漏分數）";
      counts.missing++;
    } else if ((r.soldCount !== null && r.soldCount <= 0) || (r.speed <= 0 && r.rate <= 0)) {
      status = "MISSING";
      reason = "未成交戶（去化動能為 0）";
      counts.missing++;
    }

    auditRows.push({ ...r, segLabel, status, reason });

    const segPass = state.segment === "ALL" || segLabel === state.segment;
    const roomPass = state.selectedRooms.has(r.roomGroup);
    const projPass = state.selectedProjects.has(r.project);

    // Accumulate Option A Room Supply Population (respecting segment & project filters, excluding cancelled & shops)
    if (segPass && projPass && !r.isPureCancelled && r.roomGroup !== "非住宅/店面") {
      if (!supplyMap[r.roomGroup]) {
        supplyMap[r.roomGroup] = {
          roomGroup: r.roomGroup,
          supplyUnits: 0,
          soldUnits: 0,
          unitTypeCount: 0,
          plottedCount: 0
        };
      }
      const uTot = r.totalCount !== null ? r.totalCount : 1;
      const uSold = r.soldCount !== null ? r.soldCount : 0;
      supplyMap[r.roomGroup].supplyUnits += uTot;
      supplyMap[r.roomGroup].soldUnits += uSold;
      supplyMap[r.roomGroup].unitTypeCount += 1;
      totalSupplyUnits += uTot;
      totalSoldUnits += uSold;
    }

    if (segPass && roomPass && projPass) {
      if (status === "VALID") {
        eligibleBase.push({ ...r, segLabel, isPlottedOutlier: false });
        if (supplyMap[r.roomGroup]) supplyMap[r.roomGroup].plottedCount += 1;
      } else if (status === "OUTLIER" && state.showOutliers && r.achieveRate !== null) {
        plottedOutliers.push({ ...r, segLabel, isPlottedOutlier: true });
        if (supplyMap[r.roomGroup]) supplyMap[r.roomGroup].plottedCount += 1;
      }
    }
  }

  counts.valid = eligibleBase.length;

  const supplyList = sortRoomGroups(Object.keys(supplyMap)).map(rg => {
    const item = supplyMap[rg];
    return {
      ...item,
      unsoldUnits: Math.max(0, item.supplyUnits - item.soldUnits),
      sharePct: totalSupplyUnits > 0 ? (item.supplyUnits / totalSupplyUnits) * 100 : 0,
      clearRatePct: item.supplyUnits > 0 ? (item.soldUnits / item.supplyUnits) * 100 : 0
    };
  });

  // Compute Benchmark Lines strictly from eligibleBase
  const xVals = eligibleBase.map(getXValue);
  const xBench = state.xBenchMode === "median" ? calcMedian(xVals) : calcMean(xVals);
  const yBench = 100.0;

  const classify = (item) => {
    const x = getXValue(item);
    const y = item.achieveRate;
    let q = "Q3";
    if (y >= yBench && x >= xBench) q = "Q1";
    else if (y >= yBench && x < xBench) q = "Q2";
    else if (y < yBench && x >= xBench) q = "Q4";
    else q = "Q3";
    return { ...item, xVal: x, yVal: y, quadrant: q };
  };

  const plottedBase = eligibleBase.map(classify);
  const plottedExtra = plottedOutliers.map(classify);
  const allPlotted = [...plottedBase, ...plottedExtra];

  // Option A Bubble Labels:
  // 1 bubble for (project + roomGroup) -> "閱翠 1+1房" / "新濠信義 2房"
  // >= 2 bubbles for (project + roomGroup) -> "閱翠 2房(A)" / "閱翠 2房(C/E)" (and floor hint if unit code also collides)
  const projRoomCounts = {};
  const projRoomUnitCounts = {};
  allPlotted.forEach(item => {
    const shortP = shortenProjectName(item.project);
    const { code } = extractShortUnitCode(item.unit, item.floor);
    const prKey = `${shortP}||${item.roomGroup}`;
    const pruKey = `${shortP}||${item.roomGroup}||${code}`;
    projRoomCounts[prKey] = (projRoomCounts[prKey] || 0) + 1;
    projRoomUnitCounts[pruKey] = (projRoomUnitCounts[pruKey] || 0) + 1;
  });

  allPlotted.forEach(item => {
    const shortP = shortenProjectName(item.project);
    const { code, floorHint } = extractShortUnitCode(item.unit, item.floor);
    const prKey = `${shortP}||${item.roomGroup}`;
    const pruKey = `${shortP}||${item.roomGroup}||${code}`;

    if (projRoomCounts[prKey] > 1) {
      if (projRoomUnitCounts[pruKey] > 1 && floorHint) {
        item.projectRoomLabel = `${shortP} ${item.roomGroup}(${code}·${floorHint})`;
      } else {
        item.projectRoomLabel = `${shortP} ${item.roomGroup}(${code})`;
      }
    } else {
      item.projectRoomLabel = `${shortP} ${item.roomGroup}`;
    }
  });

  // KPIs
  const unitPrices = plottedBase.map(r => r.unitPrice).filter(v => v !== null);
  const totalPrices = plottedBase.map(r => r.pureTotalMid).filter(v => v !== null);
  const achieves = plottedBase.map(r => r.achieveRate).filter(v => v !== null);

  const kpi = {
    count: plottedBase.length,
    avgUnitPrice: calcMean(unitPrices),
    minUnitPrice: unitPrices.length ? Math.min(...unitPrices) : null,
    maxUnitPrice: unitPrices.length ? Math.max(...unitPrices) : null,
    avgTotalPrice: calcMean(totalPrices),
    minTotalPrice: totalPrices.length ? Math.min(...totalPrices) : null,
    maxTotalPrice: totalPrices.length ? Math.max(...totalPrices) : null,
    xBench,
    avgAchieve: calcMean(achieves),
    passCount: achieves.filter(v => v >= 100).length
  };

  const qCounts = {
    Q1: plottedBase.filter(r => r.quadrant === "Q1").length,
    Q2: plottedBase.filter(r => r.quadrant === "Q2").length,
    Q3: plottedBase.filter(r => r.quadrant === "Q3").length,
    Q4: plottedBase.filter(r => r.quadrant === "Q4").length
  };

  return {
    counts, auditRows, plottedBase, plottedExtra, allPlotted,
    xBench, yBench, kpi, qCounts,
    supplyList, totalSupplyUnits, totalSoldUnits
  };
}

// ---------------------------------------------------------
// 7. Chart.js 自訂插件：白底繪製、區域浮水印、四象限底色與 2D 防重疊標籤
// ---------------------------------------------------------
const fgrMatrixPlugin = {
  id: "fgrMatrixPlugin",

  beforeDraw(chart) {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  },

  beforeDatasetsDraw(chart) {
    const comp = state.lastComputed;
    if (!comp || !comp.allPlotted.length) return;
    const { ctx, chartArea, scales } = chart;
    if (!chartArea || !scales.x || !scales.y) return;

    const { left, right, top, bottom } = chartArea;
    const xLine = Math.min(Math.max(scales.x.getPixelForValue(comp.xBench), left), right);
    const yLine = Math.min(Math.max(scales.y.getPixelForValue(100), top), bottom);

    ctx.save();

    // 4 Quadrant soft tinted fills
    ctx.fillStyle = QUADRANT_META.Q1.bg;
    ctx.fillRect(xLine, top, right - xLine, yLine - top);
    ctx.fillStyle = QUADRANT_META.Q2.bg;
    ctx.fillRect(left, top, xLine - left, yLine - top);
    ctx.fillStyle = QUADRANT_META.Q3.bg;
    ctx.fillRect(left, yLine, xLine - left, bottom - yLine);
    ctx.fillStyle = QUADRANT_META.Q4.bg;
    ctx.fillRect(xLine, yLine, right - xLine, bottom - yLine);

    // Stage 6 Recommended Band (130% ~ 150%)
    if (state.showRecBand) {
      const y150 = Math.max(scales.y.getPixelForValue(150), top);
      const y130 = Math.min(scales.y.getPixelForValue(130), bottom);
      if (y130 > y150) {
        ctx.fillStyle = "rgba(96, 153, 102, 0.11)";
        ctx.fillRect(left, y150, right - left, y130 - y150);
        ctx.strokeStyle = "rgba(96, 153, 102, 0.45)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(left, y150); ctx.lineTo(right, y150);
        ctx.moveTo(left, y130); ctx.lineTo(right, y130);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#40513B";
        ctx.font = "600 11px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("第六階段主力建議帶 (130%~150%)", right - 8, y130 - 5);
      }
    }

    // Benchmark Dashed Lines
    ctx.strokeStyle = "#40513B";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(xLine, top); ctx.lineTo(xLine, bottom);
    ctx.stroke();

    ctx.strokeStyle = "#609966";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(left, yLine); ctx.lineTo(right, yLine);
    ctx.stroke();
    ctx.setLineDash([]);

    // Quadrant Corner Watermark Titles
    ctx.font = "700 12px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "#047857";
    ctx.fillText("第一象限：標竿熱銷區", right - 8, top + 18);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1D4ED8";
    ctx.fillText("第二象限：價格抗性區", left + 8, top + 18);

    ctx.fillStyle = "#B91C1C";
    ctx.fillText("第三象限：結構硬傷區", left + 8, bottom - 8);

    ctx.textAlign = "right";
    ctx.fillStyle = "#B45309";
    ctx.fillText("第四象限：總價破盤區", right - 8, bottom - 8);

    // X Benchmark Tag on Top Axis
    ctx.fillStyle = "#40513B";
    ctx.font = "700 11px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "center";
    const clampedTagX = Math.min(Math.max(xLine, left + 55), right - 55);
    ctx.fillText(`基準線 ${comp.xBench.toFixed(2)}${getXUnitLabel()}`, clampedTagX, top - 6);

    // Region Scope Tag on Top-Left above chartArea (included in exported PNG!)
    const regionTxt = getRegionSummaryText();
    if (regionTxt) {
      ctx.fillStyle = "#5A6D53";
      ctx.font = "600 11px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`研究區域：${regionTxt}`, left, top - 6);
    }

    ctx.restore();
  },

  afterDatasetsDraw(chart) {
    const comp = state.lastComputed;
    const { ctx, chartArea } = chart;
    if (!chartArea) return;
    const { left, right, top, bottom } = chartArea;

    if (!comp || !comp.allPlotted.length) {
      ctx.save();
      ctx.fillStyle = "#5A6D53";
      ctx.font = "600 14px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("請於上方匯入建案《各房型分析表》（.xlsx / .csv）或貼上資料以產生四象限矩陣圖", (left + right) / 2, (top + bottom) / 2);
      ctx.restore();
      return;
    }

    if (state.labelMode === "none") return;

    ctx.save();
    ctx.font = "600 11px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";

    const boxes = [];
    chart.data.datasets.forEach((ds, dsIdx) => {
      const meta = chart.getDatasetMeta(dsIdx);
      if (meta.hidden) return;
      meta.data.forEach((pt, i) => {
        const rawPt = ds.data[i];
        if (!rawPt || !rawPt.rec) return;
        const px = pt.x;
        const py = pt.y;
        if (px < left - 2 || px > right + 2 || py < top - 2 || py > bottom + 2) return;
        const text = state.labelMode === "roomOnly" ? rawPt.rec.roomGroup : rawPt.rec.projectRoomLabel;
        const tw = ctx.measureText(text).width;
        const w = tw + 10;
        const h = 18;
        const r = rawPt.r || 8;
        let lx = px + r + 5;
        if (lx + w > right - 4) lx = px - r - 5 - w;
        let ly = py - h / 2;
        boxes.push({
          text, px, py, r,
          x: Math.max(left + 2, Math.min(lx, right - w - 2)),
          y: Math.max(top + 22, Math.min(ly, bottom - h - 22)),
          w, h,
          color: rawPt.strokeColor || "#40513B"
        });
      });
    });

    // 22-iteration 2D anti-overlap relaxation
    const padX = 3;
    const padY = 2;
    for (let iter = 0; iter < 22; iter++) {
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const overlapX = (a.w / 2 + b.w / 2 + padX) - Math.abs((a.x + a.w / 2) - (b.x + b.w / 2));
          const overlapY = (a.h / 2 + b.h / 2 + padY) - Math.abs((a.y + a.h / 2) - (b.y + b.h / 2));
          if (overlapX > 0 && overlapY > 0) {
            if (overlapY <= overlapX * 1.4) {
              const dy = (overlapY / 2) + 0.6;
              if (a.y <= b.y) { a.y -= dy; b.y += dy; }
              else { a.y += dy; b.y -= dy; }
            } else {
              const dx = (overlapX / 2) + 0.6;
              if (a.x <= b.x) { a.x -= dx; b.x += dx; }
              else { a.x += dx; b.x -= dx; }
            }
          }
        }
      }
      for (const b of boxes) {
        b.x = Math.max(left + 2, Math.min(b.x, right - b.w - 2));
        b.y = Math.max(top + 22, Math.min(b.y, bottom - b.h - 22));
      }
    }

    for (const b of boxes) {
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const dist = Math.hypot(cx - b.px, cy - b.py);
      if (dist > b.r + 14) {
        ctx.strokeStyle = "rgba(64, 81, 59, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(b.px, b.py);
        ctx.lineTo(b.x + (cx > b.px ? 0 : b.w), cy);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.strokeStyle = "rgba(157, 192, 139, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) { ctx.roundRect(b.x, b.y, b.w, b.h, 4); } else { ctx.rect(b.x, b.y, b.w, b.h); }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#243020";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(b.text, b.x + 5, b.y + b.h / 2 + 0.5);
    }

    ctx.restore();
  }
};

// ---------------------------------------------------------
// 8. UI 渲染函式群
// ---------------------------------------------------------
function calcBubbleRadius(totalPrice) {
  const p = totalPrice || 2500;
  return Math.max(6, Math.min(20, Math.sqrt(p / 22)));
}

function renderRegionBadges() {
  const txt = getRegionSummaryText();
  const badge = document.getElementById("chartRegionBadge");
  const printTxt = document.getElementById("printRegionText");
  if (txt) {
    badge.textContent = txt;
    badge.classList.remove("hidden");
    printTxt.textContent = `研究區域範圍：${txt} ｜ 限貸門檻：${state.cityLimit.toLocaleString()} 萬元`;
  } else {
    badge.classList.add("hidden");
    printTxt.textContent = `研究區域範圍：未指定 ｜ 限貸門檻：${state.cityLimit.toLocaleString()} 萬元`;
  }
}

function renderProjectTags() {
  const el = document.getElementById("projectTagList");
  const colorMap = getProjectColorMap();
  const counts = {};
  state.rawRows.forEach(r => { counts[r.project] = (counts[r.project] || 0) + 1; });
  const projs = Object.keys(counts);

  if (!projs.length) {
    el.innerHTML = `<span class="text-xs fgr-muted">尚未匯入任何建案資料，請點擊上方虛線區選取或拖曳《各房型分析表》檔案。</span>`;
    return;
  }

  el.innerHTML = projs.map(p => `
    <div class="fgr-project-pill">
      <span class="fgr-dot" style="background:${colorMap[p]}"></span>
      <input type="text" value="${escapeHtml(p)}" data-old-proj="${escapeHtml(p)}" class="proj-rename-input" title="直接修改建案名稱" />
      <span class="text-[11px] fgr-muted">(${counts[p]}筆)</span>
      <button type="button" class="proj-remove-btn text-slate-400 hover:text-rose-600 font-bold ml-0.5" data-proj="${escapeHtml(p)}" title="移除此建案">&times;</button>
    </div>
  `).join("");

  el.querySelectorAll(".proj-rename-input").forEach(inp => {
    inp.addEventListener("change", (e) => {
      const oldName = e.target.dataset.oldProj;
      const newName = e.target.value.trim();
      if (!newName || newName === oldName) { e.target.value = oldName; return; }
      state.rawRows.forEach(r => { if (r.project === oldName) r.project = newName; });
      if (state.selectedProjects.has(oldName)) {
        state.selectedProjects.delete(oldName);
        state.selectedProjects.add(newName);
      }
      autoMatchReports();
      refreshAll();
    });
  });

  el.querySelectorAll(".proj-remove-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = btn.dataset.proj;
      state.rawRows = state.rawRows.filter(r => r.project !== p);
      state.selectedProjects.delete(p);
      autoMatchReports();
      refreshAll();
    });
  });
}

function renderFilterChips() {
  const rooms = sortRoomGroups([...new Set(state.rawRows.map(r => r.roomGroup))]);
  const rEl = document.getElementById("roomFilterList");
  if (!rooms.length) {
    rEl.innerHTML = `<span class="text-xs fgr-muted">匯入資料後自動產生房型群組篩選器</span>`;
  } else {
    rEl.innerHTML = rooms.map(rm => `
      <button type="button" class="fgr-chip ${state.selectedRooms.has(rm) ? "active-forest" : ""}" data-room="${escapeHtml(rm)}">${escapeHtml(rm)}</button>
    `).join("");
    rEl.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => {
        const rm = btn.dataset.room;
        if (state.selectedRooms.has(rm)) state.selectedRooms.delete(rm);
        else state.selectedRooms.add(rm);
        refreshAll();
      });
    });
  }

  const colorMap = getProjectColorMap();
  const projs = [...new Set(state.rawRows.map(r => r.project))];
  const pEl = document.getElementById("projectFilterList");
  if (!projs.length) {
    pEl.innerHTML = `<span class="text-xs fgr-muted">匯入資料後自動產生建案篩選器</span>`;
  } else {
    pEl.innerHTML = projs.map(p => `
      <button type="button" class="fgr-chip ${state.selectedProjects.has(p) ? "active" : ""}" data-proj="${escapeHtml(p)}">
        <span class="fgr-dot" style="background:${colorMap[p]}"></span>${escapeHtml(p)}
      </button>
    `).join("");
    pEl.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.proj;
        if (state.selectedProjects.has(p)) state.selectedProjects.delete(p);
        else state.selectedProjects.add(p);
        refreshAll();
      });
    });
  }
}

function renderAudit(comp) {
  document.getElementById("auditTotal").textContent = comp.counts.total;
  document.getElementById("auditValid").textContent = comp.counts.valid;
  document.getElementById("auditCancel").textContent = comp.counts.cancelled;
  document.getElementById("auditOutlier").textContent = comp.counts.outliers;
  document.getElementById("auditMissing").textContent = comp.counts.missing;

  const tbody = document.getElementById("auditTableBody");
  if (!comp.auditRows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="px-3 py-4 text-center fgr-muted">尚未匯入任何資料</td></tr>`;
    return;
  }

  const statusBadge = {
    VALID: '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">有效</span>',
    CANCEL: '<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">解約</span>',
    OUTLIER: '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">隔離</span>',
    MISSING: '<span class="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">缺漏</span>'
  };

  tbody.innerHTML = comp.auditRows.map(r => `
    <tr>
      <td class="px-2.5 py-1.5">${statusBadge[r.status] || r.status}</td>
      <td class="px-2.5 py-1.5 font-semibold">${escapeHtml(r.project)}</td>
      <td class="px-2.5 py-1.5">${escapeHtml(r.unit)}</td>
      <td class="px-2.5 py-1.5">${escapeHtml(r.roomGroup)}</td>
      <td class="px-2.5 py-1.5">${r.pureTotalMid !== null ? Math.round(r.pureTotalMid).toLocaleString() : "—"}</td>
      <td class="px-2.5 py-1.5">
        <input type="text" class="fgr-input w-28 py-0.5 text-xs audit-edit-score" data-id="${r.id}" value="${escapeHtml(r.scoreStr)}" placeholder="實得 / 及格" />
      </td>
      <td class="px-2.5 py-1.5 font-bold ${r.achieveRate !== null ? (r.achieveRate >= 100 ? "text-emerald-700" : "text-rose-700") : "text-slate-400"}">
        ${r.achieveRate !== null ? r.achieveRate.toFixed(1) + "%" : "—"}
      </td>
      <td class="px-2.5 py-1.5">
        <input type="number" step="0.01" class="fgr-input w-20 py-0.5 text-xs audit-edit-speed" data-id="${r.id}" value="${r.speed.toFixed(2)}" />
      </td>
      <td class="px-2.5 py-1.5 fgr-muted">${escapeHtml(r.reason)}</td>
      <td class="px-2.5 py-1.5 text-center">
        <button type="button" class="text-rose-600 hover:underline font-semibold audit-del-btn" data-id="${r.id}">刪除</button>
      </td>
    </tr>
  `).join("");

  tbody.querySelectorAll(".audit-edit-score").forEach(inp => {
    inp.addEventListener("change", (e) => {
      const id = parseInt(e.target.dataset.id, 10);
      const target = state.rawRows.find(x => x.id === id);
      if (!target) return;
      target.scoreStr = e.target.value.trim();
      const sp = parseScorePair(target.scoreStr);
      target.actualScore = sp.actual;
      target.passScore = sp.pass;
      target.achieveRate = (sp.actual !== null && sp.pass > 0) ? (sp.actual / sp.pass) * 100 : null;
      refreshAll();
    });
  });

  tbody.querySelectorAll(".audit-edit-speed").forEach(inp => {
    inp.addEventListener("change", (e) => {
      const id = parseInt(e.target.dataset.id, 10);
      const target = state.rawRows.find(x => x.id === id);
      if (!target) return;
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v) && v >= 0) target.speed = v;
      refreshAll();
    });
  });

  tbody.querySelectorAll(".audit-del-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = parseInt(btn.dataset.id, 10);
      state.rawRows = state.rawRows.filter(x => x.id !== id);
      autoMatchReports();
      refreshAll();
    });
  });
}

function renderKPIsAndSupply(comp) {
  const k = comp.kpi;
  document.getElementById("kpiAvgUnitPrice").textContent = k.count && k.avgUnitPrice
    ? `${k.avgUnitPrice.toFixed(1)} 萬/坪` : "—";
  document.getElementById("kpiUnitPriceRange").textContent = k.minUnitPrice !== null
    ? `區間：${k.minUnitPrice.toFixed(1)} ～ ${k.maxUnitPrice.toFixed(1)} 萬/坪` : "區間：—";

  document.getElementById("kpiAvgTotalPrice").textContent = k.count && k.avgTotalPrice
    ? `${Math.round(k.avgTotalPrice).toLocaleString()} 萬` : "—";
  document.getElementById("kpiTotalPriceRange").textContent = k.minTotalPrice !== null
    ? `區間：${Math.round(k.minTotalPrice).toLocaleString()} ～ ${Math.round(k.maxTotalPrice).toLocaleString()} 萬` : "區間：—";

  const benchWord = state.xBenchMode === "median" ? "中位數" : "均值";
  const metricWord = state.xMetric === "monthlyUnits" ? "月銷速" : (state.xMetric === "rate" ? "去化率" : "去化速度");
  document.getElementById("kpiXBenchLabel").textContent = `X 軸基準線（${metricWord}${benchWord}）`;
  document.getElementById("kpiXBenchVal").textContent = k.count
    ? `${k.xBench.toFixed(2)} ${getXUnitLabel()}` : "—";
  document.getElementById("kpiXBenchSub").textContent = `有效基準樣本：${k.count} 筆`;

  document.getElementById("kpiAvgAchieve").textContent = k.count
    ? `${k.avgAchieve.toFixed(1)}%` : "—";
  document.getElementById("kpiPassRatio").textContent = `達標 (≥100%)：${k.passCount} / ${k.count} 筆`;

  document.getElementById("q1Count").textContent = comp.qCounts.Q1;
  document.getElementById("q2Count").textContent = comp.qCounts.Q2;
  document.getElementById("q3Count").textContent = comp.qCounts.Q3;
  document.getElementById("q4Count").textContent = comp.qCounts.Q4;

  document.getElementById("mixedSegWarning").classList.toggle("hidden", state.segment !== "ALL");

  // Render Regional Room Supply Summary (Option A Population)
  const totalRate = comp.totalSupplyUnits > 0 ? (comp.totalSoldUnits / comp.totalSupplyUnits) * 100 : 0;
  document.getElementById("supplyTotalBadge").textContent =
    `住宅總供給：${comp.totalSupplyUnits.toLocaleString()} 戶（已售 ${comp.totalSoldUnits.toLocaleString()} 戶｜整體去化率 ${totalRate.toFixed(1)}%）`;

  const grid = document.getElementById("roomSupplyGrid");
  if (!comp.supplyList.length) {
    grid.innerHTML = `<div class="col-span-full text-xs fgr-muted py-2">匯入資料後自動統計區域各房型供給戶數、去化率與上圖戶型數。</div>`;
    return;
  }

  grid.innerHTML = comp.supplyList.map(item => {
    const isSelected = state.selectedRooms.has(item.roomGroup);
    return `
      <div class="fgr-supply-card ${isSelected ? "" : "is-filtered-out"}" data-supply-room="${escapeHtml(item.roomGroup)}" title="點擊切換「${escapeHtml(item.roomGroup)}」篩選">
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold fgr-title">${escapeHtml(item.roomGroup)}</span>
          <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#9DC08B] fgr-title">${item.sharePct.toFixed(1)}%</span>
        </div>
        <div class="text-base font-extrabold fgr-title mt-1">${item.supplyUnits.toLocaleString()} <span class="text-[11px] font-normal fgr-muted">戶</span></div>
        <div class="text-[10px] fgr-muted mt-0.5">已售 ${item.soldUnits} / 餘 ${item.unsoldUnits} 戶 (${item.clearRatePct.toFixed(0)}%)</div>
        <div class="text-[10px] text-emerald-700 font-semibold mt-0.5">上圖 ${item.plottedCount} / 共 ${item.unitTypeCount} 戶型</div>
      </div>
    `;
  }).join("");

  grid.querySelectorAll("[data-supply-room]").forEach(card => {
    card.addEventListener("click", () => {
      const rm = card.dataset.supplyRoom;
      if (state.selectedRooms.has(rm)) state.selectedRooms.delete(rm);
      else state.selectedRooms.add(rm);
      refreshAll();
    });
  });
}

function renderMatrixChart(comp) {
  const ctx = document.getElementById("matrixCanvas").getContext("2d");
  const colorMap = getProjectColorMap();

  const points = comp.allPlotted.map(rec => {
    const baseHex = state.colorMode === "project"
      ? (colorMap[rec.project] || "#40513B")
      : QUADRANT_META[rec.quadrant].color;
    return {
      x: Number(rec.xVal.toFixed(3)),
      y: Number(rec.yVal.toFixed(2)),
      r: calcBubbleRadius(rec.pureTotalMid),
      rec,
      fillColor: rec.isPlottedOutlier ? "rgba(255,255,255,0.25)" : hexToRgba(baseHex, 0.72),
      strokeColor: baseHex
    };
  });

      // 1. 動態計算 X 軸上限（完全依匯入資料與基準線自適應，不寫死特定區域常數）
  const defaultEmptyX = state.xMetric === "monthlyUnits" ? 1.0
    : (state.xMetric === "rate" ? 100 : 5.0);

  let xAxisMax = defaultEmptyX;
  if (points.length > 0) {
    const xs = points.map(p => p.x).sort((a, b) => a - b);
    const xMaxData = xs[xs.length - 1];
    const xAutoMax = Math.max(comp.xBench * 1.6, xMaxData * 1.15, 0.1);

  if (state.zoomMode === "focus") {
      // 聚焦主力區：取第 85 百分位 * 1.25 或基準線 * 2.2，跨區域、跨三種 X 軸指標通用
      const p85Idx = Math.min(xs.length - 1, Math.floor((xs.length - 1) * 0.85));
      const xFocusMax = Math.max(xs[p85Idx] * 1.25, comp.xBench * 2.2, 0.1);
      xAxisMax = Math.min(xAutoMax, xFocusMax);
    } else {
      xAxisMax = xAutoMax;
    }

    if (state.xMetric === "rate" && xMaxData <= 100) {
      xAxisMax = Math.min(xAxisMax, 110);
    }
  }

  // 2. 依據目前 X 軸可視範圍內的資料點，動態聯動調整 Y 軸刻度
  const visiblePoints = points.filter(p => p.x <= xAxisMax);
  const yTargetPoints = visiblePoints.length ? visiblePoints : points;

  let yAxisMin = 50;
  let yAxisMax = 160;
  if (yTargetPoints.length > 0) {
    const yMinVis = Math.min(...yTargetPoints.map(p => p.y));
    const yMaxVis = Math.max(...yTargetPoints.map(p => p.y));

    // 強制保留 Y=100% 及格分水嶺在畫面內（至少 90%~110%）；有勾選建議帶時才保留 150% 上緣
    const yLowerAnchor = Math.min(yMinVis, 90);
    const yUpperAnchor = Math.max(yMaxVis, state.showRecBand ? 150 : 110);
    const yPad = Math.max(8, (yUpperAnchor - yLowerAnchor) * 0.12);

    yAxisMin = Math.max(0, Math.floor((yLowerAnchor - yPad) / 10) * 10);
    yAxisMax = Math.ceil((yUpperAnchor + yPad) / 10) * 10;
  }

  if (state.chartInstance) {
    state.chartInstance.destroy();
  }

  state.chartInstance = new Chart(ctx, {
    type: "bubble",
    data: {
      datasets: [{
        label: "區域房型樣本",
        data: points,
        backgroundColor: (c) => c.raw ? c.raw.fillColor : "#609966",
        borderColor: (c) => c.raw ? c.raw.strokeColor : "#40513B",
        borderWidth: (c) => (c.raw && c.raw.rec.id === state.selectedUnitId) ? 3.5 : 1.8,
        hoverBorderWidth: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24, right: 18, bottom: 8, left: 8 } },
      scales: {
        x: {
          min: 0,
          max: Number(xAxisMax.toFixed(2)),
          title: {
            display: true,
            text: getXAxisTitle(),
            color: "#40513B",
            font: { size: 12, weight: "700", family: "'Noto Sans TC', 'Microsoft JhengHei', sans-serif" }
          },
          grid: { color: "rgba(157, 192, 139, 0.28)" },
          border: { color: "#9DC08B", width: 1.5 },
          ticks: {
            color: "#40513B",
            font: { size: 11, weight: "600" }
          }
        },
        y: {
          min: yAxisMin,
          max: yAxisMax,
          title: {
            display: true,
            text: "及格基準達成率 (%) — 衡量室內格局工學品質",
            color: "#40513B",
            font: { size: 12, weight: "700", family: "'Noto Sans TC', 'Microsoft JhengHei', sans-serif" }
          },
          grid: { color: "rgba(157, 192, 139, 0.28)" },
          border: { color: "#9DC08B", width: 1.5 },
          ticks: {
            color: "#40513B",
            font: { size: 11, weight: "600" },
            callback: (v) => `${v}%`
          }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(31, 42, 28, 0.94)",
          titleColor: "#EDF1D6",
          bodyColor: "#FFFFFF",
          borderColor: "#9DC08B",
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => {
              const rec = items[0]?.raw?.rec;
              return rec ? `${rec.project} — ${rec.unit} (${rec.room})` : "";
            },
            label: (item) => {
              const rec = item.raw.rec;
              const qm = QUADRANT_META[rec.quadrant];
              const rep = rec.matchedReportId ? state.reportFiles.find(x => x.id === rec.matchedReportId) : null;
              const lines = [
                `象限歸屬：${qm.name}`,
                `房分達成率：${rec.achieveRate.toFixed(1)}%（實得 ${rec.actualScore} / 及格 ${rec.passScore}）`,
                `去化動能：${rec.speed.toFixed(2)}%/月｜${rec.monthlyUnits.toFixed(2)} 戶/月｜已售 ${rec.qtyStr}`,
                `純房屋總價：${rec.pureTotalMid ? Math.round(rec.pureTotalMid).toLocaleString() + " 萬" : "—"}（單價 ${rec.unitPrice ? rec.unitPrice.toFixed(2) + " 萬/坪" : "—"}）`,
                `純建物坪數：${rec.areaRaw}`
              ];
              if (rep) lines.push(`檢核報表：已配對（點擊氣泡檢視平面圖）`);
              return lines;
            }
          }
        }
      },
      onClick: (evt, elems) => {
        if (elems && elems.length > 0) {
          const rawPt = state.chartInstance.data.datasets[elems[0].datasetIndex].data[elems[0].index];
          if (rawPt && rawPt.rec) {
            selectUnit(rawPt.rec.id);
          }
        }
      }
    },
    plugins: [fgrMatrixPlugin]
  });
}

function renderInspector(rec) {
  const el = document.getElementById("unitInspector");
  if (!rec) {
    el.innerHTML = `<div class="h-full flex items-center justify-center text-center fgr-muted py-10">點擊左側矩陣任一氣泡，或下方 PM 診斷總表任一列，即可檢視該戶詳細量化數據、業務決策建議與《房型檢核報表》平面圖。</div>`;
    return;
  }
  const qm = QUADRANT_META[rec.quadrant];
  const rawRec = state.rawRows.find(x => x.id === rec.id) || rec;
  const matchedRep = rawRec.matchedReportId ? state.reportFiles.find(x => x.id === rawRec.matchedReportId) : null;

  // Build dropdown options for manual report linking
  const repOptions = [
    `<option value="">-- ${state.reportFiles.length ? "未配對 / 選擇對應檢核報表" : "尚未匯入檢核報表 PDF"} --</option>`,
    ...state.reportFiles.map(rf =>
      `<option value="${rf.id}" ${matchedRep && matchedRep.id === rf.id ? "selected" : ""}>${escapeHtml(rf.name)}</option>`
    )
  ].join("");

  const openFullUrl = matchedRep ? (matchedRep.blobUrl || matchedRep.viewUrl || matchedRep.previewUrl || "#") : "#";
  let previewHtml = "";
  if (matchedRep) {
    if (matchedRep.blobUrl) {
      if (matchedRep.isPdf) {
        previewHtml = `
          <div class="mt-2 rounded-lg overflow-hidden border border-[#9DC08B] bg-white">
            <iframe src="${matchedRep.blobUrl}#toolbar=0&navpanes=0&view=FitH" class="w-full h-[380px]" title="${escapeHtml(matchedRep.name)}"></iframe>
          </div>
        `;
      } else {
        previewHtml = `
          <div class="mt-2 rounded-lg overflow-hidden border border-[#9DC08B] bg-white p-1">
            <img src="${matchedRep.blobUrl}" alt="${escapeHtml(matchedRep.name)}" class="w-full max-h-[380px] object-contain mx-auto" />
          </div>
        `;
      }
    } else if (matchedRep.previewUrl) {
      // Cloud Google Drive /preview iframe works reliably for both PDF and images
      previewHtml = `
        <div class="mt-2 rounded-lg overflow-hidden border border-[#9DC08B] bg-white">
          <iframe src="${escapeHtml(matchedRep.previewUrl)}" class="w-full h-[380px]" allow="autoplay" title="${escapeHtml(matchedRep.name)}"></iframe>
        </div>
      `;
    }
  } else {
    previewHtml = `
      <div class="mt-2 rounded-lg p-3 bg-[#F7F9EE] border border-dashed border-[#9DC08B] text-center space-y-1.5">
        <div class="text-[11px] fgr-muted">尚無對應之《房型檢核報表》PDF 或家配圖</div>
        ${state.isViewMode ? "" : `<button type="button" id="btnQuickUploadReport" class="fgr-btn-secondary text-[11px] py-1 px-2.5">+ 匯入檢核報表 PDF / 圖檔</button>`}
      </div>
    `;
  }

  el.innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="text-sm font-extrabold fgr-title">${escapeHtml(rec.project)} · ${escapeHtml(rec.unit)}</div>
        <div class="text-[11px] fgr-muted mt-0.5">${escapeHtml(rec.room)} ｜ 樓層 ${escapeHtml(rec.floor)} ｜ 類別 ${rec.segLabel}</div>
      </div>
      <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${qm.badgeClass}">${qm.short}</span>
    </div>

    <div class="grid grid-cols-2 gap-2 pt-1">
      <div class="rounded-lg p-2 bg-[#F7F9EE] border border-[#9DC08B]/50">
        <div class="text-[10px] fgr-muted">房分達成率</div>
        <div class="text-base font-extrabold ${rec.achieveRate >= 100 ? "text-emerald-700" : "text-rose-700"}">${rec.achieveRate.toFixed(1)}%</div>
        <div class="text-[10px] fgr-muted">實得 ${rec.actualScore} / 及格 ${rec.passScore}</div>
      </div>
      <div class="rounded-lg p-2 bg-[#F7F9EE] border border-[#9DC08B]/50">
        <div class="text-[10px] fgr-muted">去化速度 / 月銷速</div>
        <div class="text-base font-extrabold fgr-title">${rec.speed.toFixed(2)}%/月</div>
        <div class="text-[10px] fgr-muted">${rec.monthlyUnits.toFixed(2)} 戶/月 ｜ 已售 ${escapeHtml(rec.qtyStr)}</div>
      </div>
      <div class="rounded-lg p-2 bg-[#F7F9EE] border border-[#9DC08B]/50">
        <div class="text-[10px] fgr-muted">純房屋總價 (扣車)</div>
        <div class="text-sm font-bold fgr-title">${rec.pureTotalMid ? Math.round(rec.pureTotalMid).toLocaleString() + " 萬" : "—"}</div>
        <div class="text-[10px] fgr-muted">${escapeHtml(rec.totalPriceRaw)}</div>
      </div>
      <div class="rounded-lg p-2 bg-[#F7F9EE] border border-[#9DC08B]/50">
        <div class="text-[10px] fgr-muted">純建物坪數 / 單價</div>
        <div class="text-sm font-bold fgr-title">${rec.areaMid ? rec.areaMid.toFixed(2) + " 坪" : escapeHtml(rec.areaRaw)}</div>
        <div class="text-[10px] fgr-muted">均價 ${rec.unitPrice ? rec.unitPrice.toFixed(2) + " 萬/坪" : "—"}</div>
      </div>
    </div>

    <div class="rounded-lg p-2.5 bg-[#EDF1D6]/70 border border-[#9DC08B]">
      <div class="text-[11px] font-bold fgr-title mb-1">第六階段 PM 決策與銷售對策建議</div>
      <p class="text-xs leading-relaxed fgr-title">${qm.advice}</p>
    </div>

    <!-- Linked Check Report / Floorplan Preview Section -->
    <div class="pt-1.5 border-t fgr-border-soft">
      <div class="flex items-center justify-between gap-2 mb-1">
        <span class="text-[11px] font-bold fgr-title">《房型檢核報表》/ 平面圖連動預覽</span>
        ${matchedRep ? `<a href="${escapeHtml(openFullUrl)}" target="_blank" rel="noopener" class="text-[11px] font-bold fgr-link">新視窗開啟完整報表 ↗</a>` : ""}
      </div>
      <select id="selInspectorReport" class="fgr-select w-full text-[11px] py-1 ${state.isViewMode ? "hidden" : ""}">
        ${repOptions}
      </select>
      ${previewHtml}
    </div>

    ${rec.note ? `<div class="text-[11px] fgr-muted leading-relaxed pt-1 border-t fgr-border-soft"><strong>實登 / 格局備註：</strong>${escapeHtml(rec.note)}</div>` : ""}
  `;

  // Bind manual report dropdown change
  const selRep = document.getElementById("selInspectorReport");
  if (selRep) {
    selRep.addEventListener("change", (e) => {
      const val = e.target.value;
      rawRec.manualReportId = val ? parseInt(val, 10) : null;
      autoMatchReports();
      refreshAll();
    });
  }

  // Bind quick upload button if present
  const quickBtn = document.getElementById("btnQuickUploadReport");
  if (quickBtn) {
    quickBtn.addEventListener("click", () => {
      document.getElementById("reportFileInput").click();
    });
  }
}

function renderPMTable(comp) {
  let rows = [...comp.allPlotted];
  if (state.quadFilter !== "ALL") {
    rows = rows.filter(r => r.quadrant === state.quadFilter);
  }

  rows.sort((a, b) => {
    let va = a[state.sortKey];
    let vb = b[state.sortKey];
    if (typeof va === "string") {
      return state.sortAsc ? va.localeCompare(vb, "zh-TW") : vb.localeCompare(va, "zh-TW");
    }
    va = va ?? -Infinity;
    vb = vb ?? -Infinity;
    return state.sortAsc ? va - vb : vb - va;
  });

  const tbody = document.getElementById("pmTableBody");
  if (!rows.length) {
    const emptyMsg = state.rawRows.length === 0
      ? "尚未匯入建案資料，請於上方上傳《各房型分析表》"
      : "目前篩選條件下無符合資料";
    tbody.innerHTML = `<tr><td colspan="10" class="px-4 py-6 text-center fgr-muted">${emptyMsg}</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(r => {
    const qm = QUADRANT_META[r.quadrant];
    const selCls = r.id === state.selectedUnitId ? "is-selected" : "";
    const hasRepBadge = r.matchedReportId !== null
      ? `<span class="ml-1 text-[10px] px-1 py-0.5 rounded bg-[#EDF1D6] border border-[#9DC08B] fgr-title" title="已連動檢核報表，點擊檢視平面圖">📄報表</span>`
      : "";
    return `
      <tr class="cursor-pointer ${selCls}" data-id="${r.id}">
        <td class="px-3 py-2">
          <div class="font-bold fgr-title">${escapeHtml(r.project)}${hasRepBadge}</div>
          <div class="text-[11px] fgr-muted">${escapeHtml(r.unit)}</div>
        </td>
        <td class="px-3 py-2 font-semibold">${escapeHtml(r.room)}</td>
        <td class="px-3 py-2 text-right">${r.areaMid ? r.areaMid.toFixed(2) + " 坪" : escapeHtml(r.areaRaw)}</td>
        <td class="px-3 py-2 text-right">${r.unitPrice ? r.unitPrice.toFixed(2) : "—"}</td>
        <td class="px-3 py-2 text-right font-semibold">${r.pureTotalMid ? Math.round(r.pureTotalMid).toLocaleString() : "—"}</td>
        <td class="px-3 py-2 text-center font-mono">${r.actualScore.toFixed(1)} / ${r.passScore.toFixed(1)}</td>
        <td class="px-3 py-2 text-right font-bold ${r.achieveRate >= 100 ? "text-emerald-700" : "text-rose-700"}">${r.achieveRate.toFixed(1)}%</td>
        <td class="px-3 py-2 text-right">
          <div class="font-bold">${r.speed.toFixed(2)}%/月</div>
          <div class="text-[10px] fgr-muted">${r.monthlyUnits.toFixed(2)} 戶/月 (${escapeHtml(r.qtyStr)})</div>
        </td>
        <td class="px-3 py-2 text-center">
          <span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${qm.badgeClass}">${qm.short}</span>
        </td>
        <td class="px-3 py-2 text-[11px] max-w-xs leading-snug">${qm.advice}</td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll("tr[data-id]").forEach(tr => {
    tr.addEventListener("click", () => selectUnit(parseInt(tr.dataset.id, 10)));
  });
}

function selectUnit(id) {
  state.selectedUnitId = id;
  if (!state.lastComputed) return;
  const rec = state.lastComputed.allPlotted.find(r => r.id === id) || null;
  renderInspector(rec);
  renderPMTable(state.lastComputed);
  if (state.chartInstance) state.chartInstance.update("none");
}

function refreshAll() {
  const comp = computeAnalysis();
  state.lastComputed = comp;
  renderRegionBadges();
  renderProjectTags();
  renderReportTags();
  renderFilterChips();
  renderAudit(comp);
  renderKPIsAndSupply(comp);
  renderMatrixChart(comp);
  renderPMTable(comp);
  const currentSel = comp.allPlotted.find(r => r.id === state.selectedUnitId) || null;
  renderInspector(currentSel);
}

// ---------------------------------------------------------
// 9. 檔案匯入 / 匯出（.xlsx / .csv / PNG / 範本）
// ---------------------------------------------------------
function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  let pending = files.length;
  let totalAdded = 0;

  files.forEach(file => {
    const defaultProj = cleanProjectNameFromFilename(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array", cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows2d = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" });
        totalAdded += ingestTableMatrix(rows2d, defaultProj);
      } catch (err) {
        alert(`解析檔案「${file.name}」時發生錯誤：${err.message}`);
      } finally {
        pending--;
        if (pending === 0) {
          refreshAll();
          if (totalAdded === 0) alert("未偵測到有效戶型列，請確認表頭是否包含「戶型」欄位。");
        }
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

function downloadTemplate(format) {
  const headers = [
    "建案名稱", "戶型", "樓層分佈", "建物面積(扣除車位)", "房型",
    "成交單價(萬/坪)", "總價區間(扣除車位)", "房型分數(實得/及格)",
    "房型數量(已售/戶數)", "去化率", "實質月銷速(戶/月)", "銷售月數",
    "去化速度(%/月)", "房型占比(占總住宅比率)", "戶數/總戶數", "備註（個別戶別銷售狀態）"
  ];
  const sample = [
    "範例建案", "標準兩房 (A戶)", "3～12F", "26.68 坪", "2房2廳2衛",
    142.31, "3,716 ～ 3,836 萬", "90.8 / 55.0",
    "3/22", 0.1364, 0.59, 5.1, 0.0267, 0.3235, "22/68戶", "範例列，分數採實得/及格標準格式"
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "系統匯入範本");
  if (format === "csv") {
    XLSX.writeFile(wb, "2026_FGR_區域房型分析範本.csv", { bookType: "csv" });
  } else {
    XLSX.writeFile(wb, "2026_FGR_區域房型分析範本.xlsx");
  }
}

function exportMatrixPng() {
  if (!state.chartInstance) return;
  const regionTag = [state.regionCity, state.regionDistrict.trim(), state.regionCircle.trim()].filter(Boolean).join("_");
  const prefix = regionTag ? `2026_FGR_${regionTag}_矩陣圖` : "2026_FGR_區域房型競爭力矩陣";
  const link = document.createElement("a");
  link.download = `${prefix}_${new Date().toISOString().slice(0, 10)}.png`;
  link.href = state.chartInstance.toBase64Image("image/png", 1.0);
  link.click();
}

function exportPMXlsx() {
  if (!state.lastComputed || !state.lastComputed.allPlotted.length) {
    alert("目前沒有可匯出的有效診斷資料。");
    return;
  }
  const comp = state.lastComputed;
  const regionText = getRegionSummaryText() || "未指定";

  // Sheet 1: Cross-Project PM Diagnosis Table
  const rows = comp.allPlotted.map(r => ({
    "研究區域": regionText,
    "建案名稱": r.project,
    "戶型": r.unit,
    "實質房型": r.room,
    "房型群組": r.roomGroup,
    "純建物坪數": r.areaMid ? Number(r.areaMid.toFixed(2)) : r.areaRaw,
    "純單價(萬/坪)": r.unitPrice || "",
    "純房屋總價(萬)": r.pureTotalMid ? Math.round(r.pureTotalMid) : "",
    "房型分數(實得/及格)": `${r.actualScore.toFixed(1)} / ${r.passScore.toFixed(1)}`,
    "房分達成率(%)": Number(r.achieveRate.toFixed(1)),
    "去化速度(%/月)": Number(r.speed.toFixed(2)),
    "實質月銷速(戶/月)": Number(r.monthlyUnits.toFixed(2)),
    "矩陣象限": QUADRANT_META[r.quadrant].name,
    "PM 決策與銷售對策建議": QUADRANT_META[r.quadrant].advice
  }));
  const ws1 = XLSX.utils.json_to_sheet(rows);

  // Sheet 2: Regional Room Supply Structure Summary
  const supplyRows = comp.supplyList.map(s => ({
    "研究區域": regionText,
    "房型群組": s.roomGroup,
    "區域供給總戶數(戶)": s.supplyUnits,
    "供給占比(%)": Number(s.sharePct.toFixed(1)),
    "已售戶數(戶)": s.soldUnits,
    "餘屋戶數(戶)": s.unsoldUnits,
    "整體去化率(%)": Number(s.clearRatePct.toFixed(1)),
    "包含戶型種數": s.unitTypeCount,
    "有效上圖戶型數": s.plottedCount
  }));
  const ws2 = XLSX.utils.json_to_sheet(supplyRows);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws1, "跨案PM診斷總表");
  XLSX.utils.book_append_sheet(wb, ws2, "區域房型供給統計");
  XLSX.writeFile(wb, `2026_FGR_跨案PM決策診斷總表_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

// ---------------------------------------------------------
// 10. 工具輔助函式
// ---------------------------------------------------------
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hexToRgba(hex, alpha) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ---------------------------------------------------------
// 10.5 個人 Google Drive 雲端儲存、分享網址與總監唯讀簡報模式
// ---------------------------------------------------------
function loadLocalCloudConfig() {
  try {
    const raw = localStorage.getItem(CLOUD_CFG_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return { apiUrl: DEFAULT_CLOUD_API_URL || "", apiKey: "" };
}

function saveLocalCloudConfig(apiUrl, apiKey) {
  try {
    localStorage.setItem(CLOUD_CFG_STORAGE_KEY, JSON.stringify({
      apiUrl: String(apiUrl || "").trim(),
      apiKey: String(apiKey || "").trim()
    }));
  } catch (e) { /* ignore */ }
}

function extractGasDeploymentId(apiUrl) {
  const m = String(apiUrl || "").trim().match(/\/macros\/s\/([A-Za-z0-9_\-]+)\/exec/i);
  return m ? m[1] : "";
}

function buildGasUrlFromDeploymentId(depId) {
  const clean = String(depId || "").trim();
  if (!clean || !/^[A-Za-z0-9_\-]+$/.test(clean)) return "";
  return `https://script.google.com/macros/s/${clean}/exec`;
}

function buildShareUrls(snapshotId, apiUrl) {
  const baseUrl = window.location.origin + window.location.pathname;
  const depId = extractGasDeploymentId(apiUrl);
  const useDefault = DEFAULT_CLOUD_API_URL && apiUrl.trim() === DEFAULT_CLOUD_API_URL.trim();
  const epParam = (!useDefault && depId) ? `&ep=${encodeURIComponent(depId)}` : "";
  return {
    viewUrl: `${baseUrl}?share=${encodeURIComponent(snapshotId)}${epParam}&mode=view`,
    editUrl: `${baseUrl}?share=${encodeURIComponent(snapshotId)}${epParam}`
  };
}

async function callCloudGet(apiUrl, queryObj) {
  const url = new URL(apiUrl);
  Object.keys(queryObj || {}).forEach(k => url.searchParams.set(k, queryObj[k]));
  const resp = await fetch(url.toString(), { method: "GET", redirect: "follow" });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  if (!data || data.ok === false) {
    throw new Error(data && data.error ? data.error : "雲端回傳未知錯誤");
  }
  return data;
}

async function callCloudPost(apiUrl, payload) {
  // 使用 text/plain 避免觸發瀏覽器 CORS OPTIONS preflight（Google Apps Script 規定）
  const resp = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
    redirect: "follow"
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  if (!data || data.ok === false) {
    throw new Error(data && data.error ? data.error : "雲端寫入回傳未知錯誤");
  }
  return data;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || "");
      const commaIdx = res.indexOf(",");
      resolve(commaIdx !== -1 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error(`無法讀取檔案：${file.name}`));
    reader.readAsDataURL(file);
  });
}

function setCloudProgress(pct, text) {
  const wrap = document.getElementById("cloudProgressWrap");
  const bar = document.getElementById("cloudProgressBar");
  const txt = document.getElementById("cloudProgressText");
  const pctEl = document.getElementById("cloudProgressPct");
  wrap.classList.remove("hidden");
  bar.style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
  txt.textContent = text;
  pctEl.textContent = `${Math.round(pct)}%`;
}

function openCloudSaveModal() {
  if (!state.rawRows.length) {
    alert("請先匯入至少一份《各房型分析表》後，再執行雲端儲存與分享。");
    return;
  }
  const cfg = loadLocalCloudConfig();
  document.getElementById("iptCloudApiUrl").value = cfg.apiUrl || "";
  document.getElementById("iptCloudApiKey").value = cfg.apiKey || "";

  const regionTxt = getRegionSummaryText();
  const defaultTitle = state.currentSnapshotTitle
    || (regionTxt ? `${regionTxt} 區域房型競爭力分析` : `區域房型競爭力分析 (${new Date().toISOString().slice(0, 10)})`);
  document.getElementById("iptCloudTitle").value = defaultTitle;

  const totalMB = state.reportFiles.reduce((acc, r) => acc + parseFloat(r.sizeMB || 0), 0);
  const newUploads = state.reportFiles.filter(r => !r.driveFileId && r.rawFile).length;
  document.getElementById("cloudUploadSummary").textContent =
    `目前待儲存：${state.rawRows.length} 筆戶型資料、${state.reportFiles.length} 份檢核報表（約 ${totalMB.toFixed(1)} MB，其中 ${newUploads} 份為新檔需上傳）`;

  document.getElementById("cloudProgressWrap").classList.add("hidden");
  document.getElementById("cloudShareResult").classList.add("hidden");
  document.getElementById("cloudTestStatus").classList.add("hidden");
  document.getElementById("cloudSaveModal").classList.remove("hidden");
}

async function testCloudConnection() {
  const apiUrl = document.getElementById("iptCloudApiUrl").value.trim();
  const apiKey = document.getElementById("iptCloudApiKey").value.trim();
  const statusEl = document.getElementById("cloudTestStatus");
  statusEl.classList.remove("hidden", "text-emerald-700", "text-rose-700");

  if (!apiUrl || !apiUrl.includes("/exec")) {
    statusEl.classList.add("text-rose-700");
    statusEl.textContent = "❌ 請輸入正確的 Google Apps Script Web App 網址（應以 /exec 結尾）。";
    return;
  }
  statusEl.textContent = "⏳ 正在測試 Google Apps Script 連線與管理密碼...";
  try {
    saveLocalCloudConfig(apiUrl, apiKey);
    const pingRes = await callCloudGet(apiUrl, { action: "ping" });
    if (apiKey) {
      await callCloudGet(apiUrl, { action: "list", key: apiKey });
      statusEl.classList.add("text-emerald-700");
      statusEl.textContent = `✅ 連線與管理密碼驗證通過！（${pingRes.message || "OK"}）`;
    } else {
      statusEl.classList.add("text-emerald-700");
      statusEl.textContent = `✅ 後端連線正常，請記得填入管理密碼才能儲存快照。`;
    }
  } catch (err) {
    statusEl.classList.add("text-rose-700");
    statusEl.textContent = `❌ 連線或驗證失敗：${err.message}`;
  }
}

async function executeCloudSave() {
  const title = document.getElementById("iptCloudTitle").value.trim();
  const apiUrl = document.getElementById("iptCloudApiUrl").value.trim();
  const apiKey = document.getElementById("iptCloudApiKey").value.trim();
  const includeReports = document.getElementById("chkUploadReports").checked;

  if (!title) { alert("請填寫快照名稱。"); return; }
  if (!apiUrl || !apiUrl.includes("/exec")) { alert("請填寫正確的 Google Apps Script Web App 部署網址（.../exec）。"); return; }
  if (!apiKey) { alert("請填寫管理密碼（與 Code.gs 的 ADMIN_KEY 一致）。"); return; }

  saveLocalCloudConfig(apiUrl, apiKey);

  const btn = document.getElementById("btnConfirmCloudSave");
  btn.disabled = true;
  btn.textContent = "儲存中，請勿關閉視窗...";
  document.getElementById("cloudShareResult").classList.add("hidden");

  try {
    // Step 1: Init snapshot folder
    setCloudProgress(5, "步驟 1/3：建立個人 Google Drive 快照資料夾...");
    const initRes = await callCloudPost(apiUrl, {
      action: "initSnapshot",
      apiKey,
      snapshotId: state.currentSnapshotId || "",
      title
    });
    const snapshotId = initRes.snapshotId;
    const folderId = initRes.folderId;

    // Step 2: Sequentially upload PDF / Image reports that are not yet in Drive
    const reportsToSave = [];
    if (includeReports && state.reportFiles.length > 0) {
      const total = state.reportFiles.length;
      for (let i = 0; i < total; i++) {
        const rep = state.reportFiles[i];
        const pct = 10 + ((i + 1) / total) * 75;
        if (rep.driveFileId && rep.previewUrl) {
          setCloudProgress(pct, `步驟 2/3：略過已存於雲端之報表 (${i + 1}/${total})：${rep.name}`);
        } else if (rep.rawFile) {
          if (rep.rawFile.size > 25 * 1024 * 1024) {
            throw new Error(`檔案「${rep.name}」超過單檔 25 MB 上限，請壓縮後再上傳。`);
          }
          setCloudProgress(pct, `步驟 2/3：正在上傳檢核報表 (${i + 1}/${total})：${rep.name}`);
          const b64 = await readFileAsBase64(rep.rawFile);
          const upRes = await callCloudPost(apiUrl, {
            action: "uploadFile",
            apiKey,
            folderId,
            fileName: rep.name,
            mimeType: rep.mimeType || (rep.isPdf ? "application/pdf" : "image/png"),
            base64Data: b64
          });
          rep.driveFileId = upRes.fileId;
          rep.previewUrl = upRes.previewUrl;
          rep.viewUrl = upRes.viewUrl;
        }
        if (rep.driveFileId) {
          reportsToSave.push({
            id: rep.id,
            name: rep.name,
            isPdf: rep.isPdf,
            mimeType: rep.mimeType || "application/pdf",
            sizeMB: rep.sizeMB,
            driveFileId: rep.driveFileId,
            previewUrl: rep.previewUrl,
            viewUrl: rep.viewUrl
          });
        }
      }
    }

    // Step 3: Save lightweight snapshot.json manifest
    setCloudProgress(92, "步驟 3/3：寫入分析數據與篩選設定檔 (snapshot.json)...");
    const manifest = {
      version: "4.0",
      title,
      regionSummary: getRegionSummaryText(),
      region: {
        city: state.regionCity,
        district: state.regionDistrict,
        circle: state.regionCircle,
        date: state.regionDate
      },
      settings: {
        cityLimit: state.cityLimit,
        priceBasis: state.priceBasis,
        segment: state.segment,
        selectedRooms: [...state.selectedRooms],
        selectedProjects: [...state.selectedProjects],
        excludeCancel: state.excludeCancel,
        excludeMerged: state.excludeMerged,
        isolateOutliers: state.isolateOutliers,
        showOutliers: state.showOutliers,
        showRecBand: state.showRecBand,
        xMetric: state.xMetric,
        xBenchMode: state.xBenchMode,
        colorMode: state.colorMode,
        labelMode: state.labelMode,
        zoomMode: state.zoomMode,
        quadFilter: state.quadFilter
      },
      rawRows: state.rawRows.map(r => ({ ...r })),
      reportFiles: reportsToSave
    };

    const saveRes = await callCloudPost(apiUrl, {
      action: "saveManifest",
      apiKey,
      folderId,
      snapshotId,
      manifest
    });

    state.currentSnapshotId = snapshotId;
    state.currentSnapshotTitle = title;
    state.currentSnapshotSavedAt = saveRes.savedAt || new Date().toISOString();

    setCloudProgress(100, "全部資料與報表已安全寫入您的個人 Google 雲端硬碟！");

    const urls = buildShareUrls(snapshotId, apiUrl);
    document.getElementById("iptShareViewUrl").value = urls.viewUrl;
    document.getElementById("lnkOpenViewUrl").href = urls.viewUrl;
    document.getElementById("iptShareEditUrl").value = urls.editUrl;
    document.getElementById("cloudShareResult").classList.remove("hidden");
  } catch (err) {
    alert(`雲端儲存失敗：${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "開始儲存並產生分享網址";
  }
}

function applyViewMode(enabled) {
  state.isViewMode = Boolean(enabled);
  document.body.classList.toggle("is-view-mode", state.isViewMode);
  const banner = document.getElementById("viewModeBanner");
  if (state.isViewMode) {
    banner.classList.remove("hidden");
    document.getElementById("viewBannerTitle").textContent = state.currentSnapshotTitle || "區域房型分析快照";
    const savedDisplay = state.currentSnapshotSavedAt
      ? new Date(state.currentSnapshotSavedAt).toLocaleString("zh-TW")
      : "";
    const regionTxt = getRegionSummaryText();
    document.getElementById("viewBannerMeta").textContent =
      [regionTxt ? `研究區域：${regionTxt}` : "", savedDisplay ? `更新時間：${savedDisplay}` : ""].filter(Boolean).join(" ｜ ")
      || "已載入雲端分析快照（可自由篩選房型、點擊氣泡檢視平面圖與匯出報告）";
  } else {
    banner.classList.add("hidden");
  }
}

function restoreSnapshotManifest(snapshotId, manifest) {
  // Clear existing blob URLs
  state.reportFiles.forEach(r => { if (r.blobUrl) URL.revokeObjectURL(r.blobUrl); });

  state.currentSnapshotId = snapshotId;
  state.currentSnapshotTitle = manifest.title || "";
  state.currentSnapshotSavedAt = manifest.savedAt || "";

  // Restore Region fields
  const reg = manifest.region || {};
  state.regionCity = reg.city || "台北市";
  state.regionDistrict = reg.district || "";
  state.regionCircle = reg.circle || "";
  state.regionDate = reg.date || "";
  document.getElementById("selRegionCity").value = state.regionCity;
  document.getElementById("iptRegionDistrict").value = state.regionDistrict;
  document.getElementById("iptRegionCircle").value = state.regionCircle;
  document.getElementById("iptRegionDate").value = state.regionDate;

  // Restore Report files (Cloud Drive URLs)
  const reps = manifest.reportFiles || [];
  let maxRepId = 0;
  state.reportFiles = reps.map(r => {
    if (r.id > maxRepId) maxRepId = r.id;
    return {
      id: r.id,
      name: r.name,
      isPdf: Boolean(r.isPdf),
      mimeType: r.mimeType || "application/pdf",
      sizeMB: r.sizeMB || "0",
      blobUrl: null,
      rawFile: null,
      driveFileId: r.driveFileId,
      previewUrl: r.previewUrl || (r.driveFileId ? `https://drive.google.com/file/d/${r.driveFileId}/preview` : null),
      viewUrl: r.viewUrl || (r.driveFileId ? `https://drive.google.com/file/d/${r.driveFileId}/view` : null),
      matchedCount: 0
    };
  });
  state.nextReportId = maxRepId + 1;

  // Restore Raw rows
  const rows = manifest.rawRows || [];
  let maxRowId = 0;
  state.rawRows = rows.map(r => {
    if (r.id > maxRowId) maxRowId = r.id;
    return { ...r };
  });
  state.nextId = maxRowId + 1;

  // Restore Settings & sync DOM controls
  const st = manifest.settings || {};
  state.cityLimit = st.cityLimit || 7000;
  state.priceBasis = st.priceBasis || "withParkingFirst";
  state.segment = st.segment || "A";
  state.selectedRooms = new Set(st.selectedRooms || [...new Set(state.rawRows.map(r => r.roomGroup))]);
  state.selectedProjects = new Set(st.selectedProjects || [...new Set(state.rawRows.map(r => r.project))]);
  state.excludeCancel = st.excludeCancel !== undefined ? st.excludeCancel : true;
  state.excludeMerged = st.excludeMerged !== undefined ? st.excludeMerged : false;
  state.isolateOutliers = st.isolateOutliers !== undefined ? st.isolateOutliers : true;
  state.showOutliers = st.showOutliers !== undefined ? st.showOutliers : false;
  state.showRecBand = st.showRecBand !== undefined ? st.showRecBand : true;
  state.xMetric = st.xMetric || "speed";
  state.xBenchMode = st.xBenchMode || "mean";
  state.colorMode = st.colorMode || "quadrant";
  state.labelMode = st.labelMode || "projectRoom";
  state.zoomMode = st.zoomMode || "auto";
  state.quadFilter = st.quadFilter || "ALL";
  state.selectedUnitId = null;

  document.getElementById("selCityLimit").value = String(state.cityLimit);
  document.getElementById("selPriceBasis").value = state.priceBasis;
  document.querySelectorAll("#segBtnGroup button").forEach(b => b.classList.toggle("active", b.dataset.seg === state.segment));
  document.getElementById("chkExcludeCancel").checked = state.excludeCancel;
  document.getElementById("chkExcludeMerged").checked = state.excludeMerged;
  document.getElementById("chkIsolateOutliers").checked = state.isolateOutliers;
  document.getElementById("chkShowOutliers").checked = state.showOutliers;
  document.getElementById("chkShowRecBand").checked = state.showRecBand;
  document.getElementById("selXMetric").value = state.xMetric;
  document.getElementById("selXBench").value = state.xBenchMode;
  document.getElementById("selColorMode").value = state.colorMode;
  document.getElementById("selLabelMode").value = state.labelMode;
  document.getElementById("selQuadFilter").value = state.quadFilter;
  document.getElementById("btnZoomAuto").classList.toggle("active", state.zoomMode === "auto");
  document.getElementById("btnZoomFocus").classList.toggle("active", state.zoomMode === "focus");

  autoMatchReports();
  applyViewMode(state.isViewMode);
  refreshAll();
}

async function loadSnapshotFromCloud(apiUrl, snapshotId, viewMode) {
  const overlay = document.getElementById("cloudLoadingOverlay");
  overlay.classList.remove("hidden");
  document.getElementById("cloudLoadingTitle").textContent = "正在從 Google Drive 載入區域分析快照...";
  try {
    const res = await callCloudGet(apiUrl, { action: "load", id: snapshotId });
    state.isViewMode = Boolean(viewMode);
    restoreSnapshotManifest(snapshotId, res.manifest);
  } catch (err) {
    alert(`載入雲端快照失敗：${err.message}`);
  } finally {
    overlay.classList.add("hidden");
  }
}

async function refreshCloudSnapshotList() {
  const cfg = loadLocalCloudConfig();
  const statusEl = document.getElementById("cloudListStatus");
  const box = document.getElementById("cloudListContainer");

  if (!cfg.apiUrl || !cfg.apiKey) {
    statusEl.textContent = "尚未設定 Google Apps Script 連線網址或管理密碼。";
    box.innerHTML = `<div class="p-4 text-center text-xs fgr-muted bg-[#F7F9EE] rounded-xl border border-dashed border-[#9DC08B]">請先點擊右上角「☁️ 儲存並分享網址」填入您的 Web App 部署網址與管理密碼並測試連線。</div>`;
    return;
  }

  statusEl.textContent = "⏳ 正在讀取個人 Google Drive 快照清單...";
  box.innerHTML = "";
  try {
    const res = await callCloudGet(cfg.apiUrl, { action: "list", key: cfg.apiKey });
    const items = res.items || [];
    statusEl.textContent = `共找到 ${items.length} 份雲端分析快照`;
    if (!items.length) {
      box.innerHTML = `<div class="p-6 text-center text-xs fgr-muted bg-[#F7F9EE] rounded-xl">目前雲端硬碟尚未儲存任何快照。</div>`;
      return;
    }

    box.innerHTML = items.map(it => {
      const savedTime = it.savedAt ? new Date(it.savedAt).toLocaleString("zh-TW") : "—";
      const urls = buildShareUrls(it.snapshotId, cfg.apiUrl);
      return `
        <div class="p-3 rounded-xl border border-[#9DC08B]/70 bg-[#F7F9EE] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="text-xs sm:text-sm font-extrabold fgr-title">${escapeHtml(it.title || it.snapshotId)}</div>
            <div class="text-[11px] fgr-muted mt-0.5">
              ${it.regionSummary ? `${escapeHtml(it.regionSummary)} ｜ ` : ""}${it.unitCount || 0} 筆戶型 ｜ ${it.reportCount || 0} 份報表 ｜ 更新：${escapeHtml(savedTime)}
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap shrink-0">
            <button type="button" class="fgr-btn-primary text-[11px] py-1 px-2.5 cloud-item-load" data-sid="${escapeHtml(it.snapshotId)}">載入編輯</button>
            <button type="button" class="fgr-btn-secondary text-[11px] py-1 px-2.5 cloud-item-copy" data-url="${escapeHtml(urls.viewUrl)}">複製總監網址</button>
            <button type="button" class="fgr-btn-danger text-[11px] py-1 px-2 cloud-item-del" data-sid="${escapeHtml(it.snapshotId)}">刪除</button>
          </div>
        </div>
      `;
    }).join("");

    box.querySelectorAll(".cloud-item-load").forEach(btn => {
      btn.addEventListener("click", async () => {
        const sid = btn.dataset.sid;
        document.getElementById("cloudListModal").classList.add("hidden");
        await loadSnapshotFromCloud(cfg.apiUrl, sid, false);
      });
    });

    box.querySelectorAll(".cloud-item-copy").forEach(btn => {
      btn.addEventListener("click", async () => {
        await copyTextToClipboard(btn.dataset.url, btn, "已複製總監網址 ✓");
      });
    });

    box.querySelectorAll(".cloud-item-del").forEach(btn => {
      btn.addEventListener("click", async () => {
        const sid = btn.dataset.sid;
        if (!confirm("確定將此雲端快照移至 Google Drive 垃圾桶？")) return;
        try {
          await callCloudPost(cfg.apiUrl, { action: "deleteSnapshot", apiKey: cfg.apiKey, snapshotId: sid });
          await refreshCloudSnapshotList();
        } catch (err) {
          alert(`刪除失敗：${err.message}`);
        }
      });
    });
  } catch (err) {
    statusEl.textContent = `讀取失敗：${err.message}`;
  }
}

async function copyTextToClipboard(text, btnEl, successLabel) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
  if (btnEl) {
    const orig = btnEl.textContent;
    btnEl.textContent = successLabel || "已複製 ✓";
    setTimeout(() => { btnEl.textContent = orig; }, 1600);
  }
}

// ---------------------------------------------------------
// 11. 事件綁定與雙保險啟動（相容 CodePen 與 GitHub Pages）
// ---------------------------------------------------------
function initApp() {
  // Header toolbar
  document.getElementById("btnTplXlsx").addEventListener("click", () => downloadTemplate("xlsx"));
  document.getElementById("btnTplCsv").addEventListener("click", () => downloadTemplate("csv"));
  document.getElementById("btnPrintPdf").addEventListener("click", () => window.print());

  // Analysis table dropzone & file input
  const dropZone = document.getElementById("dropZone");
  const fileInput = document.getElementById("fileInput");
  dropZone.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", (e) => { handleFiles(e.target.files); e.target.value = ""; });
  dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("is-dragover"); });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("is-dragover"));
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("is-dragover");
    handleFiles(e.dataTransfer.files);
  });

  // Check report PDF/image dropzone & file input
  const reportDropZone = document.getElementById("reportDropZone");
  const reportFileInput = document.getElementById("reportFileInput");
  reportDropZone.addEventListener("click", () => reportFileInput.click());
  reportFileInput.addEventListener("change", (e) => { handleReportFiles(e.target.files); e.target.value = ""; });
  reportDropZone.addEventListener("dragover", (e) => { e.preventDefault(); reportDropZone.classList.add("is-dragover"); });
  reportDropZone.addEventListener("dragleave", () => reportDropZone.classList.remove("is-dragover"));
  reportDropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    reportDropZone.classList.remove("is-dragover");
    handleReportFiles(e.dataTransfer.files);
  });

  document.getElementById("btnClearReports").addEventListener("click", clearAllReportFiles);

  // Clear all data & reports
  document.getElementById("btnClearAll").addEventListener("click", () => {
    state.rawRows = [];
    state.selectedRooms.clear();
    state.selectedProjects.clear();
    state.selectedUnitId = null;
    state.currentSnapshotId = null;
    state.currentSnapshotTitle = "";
    state.currentSnapshotSavedAt = "";
    clearAllReportFiles();
  });

  // Audit drawer toggle
  document.getElementById("btnToggleAudit").addEventListener("click", (e) => {
    const drawer = document.getElementById("auditDrawer");
    const isHidden = drawer.classList.toggle("hidden");
    e.target.textContent = isHidden ? "展開資料稽核與編修明細 ▾" : "收合資料稽核與編修明細 ▴";
  });

  // Region scope inputs (4 fields)
  document.getElementById("selRegionCity").addEventListener("change", (e) => {
    state.regionCity = e.target.value;
    const mappedLimit = CITY_LIMIT_MAP[state.regionCity] || 4000;
    state.cityLimit = mappedLimit;
    document.getElementById("selCityLimit").value = String(mappedLimit);
    refreshAll();
  });
  document.getElementById("iptRegionDistrict").addEventListener("input", (e) => {
    state.regionDistrict = e.target.value;
    renderRegionBadges();
    if (state.chartInstance) state.chartInstance.update("none");
  });
  document.getElementById("iptRegionCircle").addEventListener("input", (e) => {
    state.regionCircle = e.target.value;
    renderRegionBadges();
    if (state.chartInstance) state.chartInstance.update("none");
  });
  document.getElementById("iptRegionDate").addEventListener("input", (e) => {
    state.regionDate = e.target.value;
    renderRegionBadges();
    if (state.chartInstance) state.chartInstance.update("none");
  });

  // Stage 1 controls
  document.getElementById("selCityLimit").addEventListener("change", (e) => {
    state.cityLimit = parseInt(e.target.value, 10);
    refreshAll();
  });
  document.getElementById("selPriceBasis").addEventListener("change", (e) => {
    state.priceBasis = e.target.value;
    refreshAll();
  });
  document.querySelectorAll("#segBtnGroup button").forEach(btn => {
    btn.addEventListener("click", () => {
      state.segment = btn.dataset.seg;
      document.querySelectorAll("#segBtnGroup button").forEach(b => b.classList.toggle("active", b === btn));
      refreshAll();
    });
  });

  // Room & project select-all toggles
  document.getElementById("btnToggleAllRooms").addEventListener("click", () => {
    const allRooms = [...new Set(state.rawRows.map(r => r.roomGroup))];
    if (state.selectedRooms.size === allRooms.length) state.selectedRooms.clear();
    else allRooms.forEach(r => state.selectedRooms.add(r));
    refreshAll();
  });
  document.getElementById("btnToggleAllProjects").addEventListener("click", () => {
    const allProjs = [...new Set(state.rawRows.map(r => r.project))];
    if (state.selectedProjects.size === allProjs.length) state.selectedProjects.clear();
    else allProjs.forEach(p => state.selectedProjects.add(p));
    refreshAll();
  });

  // Cleansing & chart parameter checkboxes/selects
  const bindChk = (id, key) => {
    document.getElementById(id).addEventListener("change", (e) => {
      state[key] = e.target.checked;
      refreshAll();
    });
  };
  bindChk("chkExcludeCancel", "excludeCancel");
  bindChk("chkExcludeMerged", "excludeMerged");
  bindChk("chkIsolateOutliers", "isolateOutliers");
  bindChk("chkShowOutliers", "showOutliers");
  bindChk("chkShowRecBand", "showRecBand");

  const bindSel = (id, key) => {
    document.getElementById(id).addEventListener("change", (e) => {
      state[key] = e.target.value;
      refreshAll();
    });
  };
  bindSel("selXMetric", "xMetric");
  bindSel("selXBench", "xBenchMode");
  bindSel("selColorMode", "colorMode");
  bindSel("selLabelMode", "labelMode");
  bindSel("selQuadFilter", "quadFilter");

  // Zoom mode toggle
  document.getElementById("btnZoomAuto").addEventListener("click", () => {
    state.zoomMode = "auto";
    document.getElementById("btnZoomAuto").classList.add("active");
    document.getElementById("btnZoomFocus").classList.remove("active");
    refreshAll();
  });
  document.getElementById("btnZoomFocus").addEventListener("click", () => {
    state.zoomMode = "focus";
    document.getElementById("btnZoomFocus").classList.add("active");
    document.getElementById("btnZoomAuto").classList.remove("active");
    refreshAll();
  });

  // Export buttons
  document.getElementById("btnExportPng").addEventListener("click", exportMatrixPng);
  document.getElementById("btnExportXlsx").addEventListener("click", exportPMXlsx);

  // Table sorting
  document.querySelectorAll("#pmTable thead th[data-sort]").forEach(th => {
    th.addEventListener("click", () => {
      const k = th.dataset.sort;
      if (state.sortKey === k) state.sortAsc = !state.sortAsc;
      else { state.sortKey = k; state.sortAsc = false; }
      if (state.lastComputed) renderPMTable(state.lastComputed);
    });
  });

  // Paste modal
  const pasteModal = document.getElementById("pasteModal");
  document.getElementById("btnOpenPaste").addEventListener("click", () => pasteModal.classList.remove("hidden"));
  document.getElementById("btnClosePaste").addEventListener("click", () => pasteModal.classList.add("hidden"));
  document.getElementById("btnCancelPaste").addEventListener("click", () => pasteModal.classList.add("hidden"));
  document.getElementById("btnConfirmPaste").addEventListener("click", () => {
    const txt = document.getElementById("txtPasteData").value.trim();
    const defProj = document.getElementById("iptPasteProject").value.trim() || "貼上建案";
    if (!txt) { alert("請先貼上表格內容。"); return; }
    const rows2d = txt.split(/\r?\n/).map(line => line.split("\t"));
    const added = ingestTableMatrix(rows2d, defProj);
    if (added > 0) {
      document.getElementById("txtPasteData").value = "";
      pasteModal.classList.add("hidden");
      refreshAll();
    } else {
      alert("未能解析有效資料列，請確認已包含表頭且為 Tab 分隔表格。");
    }
  });

  // Manual add modal
  const manualModal = document.getElementById("manualModal");
  document.getElementById("btnOpenManual").addEventListener("click", () => manualModal.classList.remove("hidden"));
  document.getElementById("btnCloseManual").addEventListener("click", () => manualModal.classList.add("hidden"));
  document.getElementById("btnCancelManual").addEventListener("click", () => manualModal.classList.add("hidden"));
  document.getElementById("btnConfirmManual").addEventListener("click", () => {
    const proj = document.getElementById("mProject").value.trim();
    const unit = document.getElementById("mUnit").value.trim();
    const score = document.getElementById("mScore").value.trim();
    if (!proj || !unit || !score) {
      alert("請填寫必填欄位：建案名稱、戶型代號、房型分數 (實得 / 及格)。");
      return;
    }
    const rec = buildRecord({
      project: proj,
      unit,
      room: document.getElementById("mRoom").value.trim() || "2房2廳2衛",
      area: document.getElementById("mArea").value ? `${document.getElementById("mArea").value} 坪` : "—",
      unitPrice: document.getElementById("mUnitPrice").value,
      totalPrice: document.getElementById("mTotalPrice").value ? `${document.getElementById("mTotalPrice").value} 萬` : "—",
      scoreStr: score,
      qtyStr: document.getElementById("mQty").value.trim() || "1/10",
      months: document.getElementById("mMonths").value || 12,
      speed: `${document.getElementById("mSpeed").value || 1.0}%`,
      note: document.getElementById("mNote").value.trim()
    });
    state.rawRows.push(rec);
    state.selectedRooms.add(rec.roomGroup);
    state.selectedProjects.add(rec.project);
    autoMatchReports();
    manualModal.classList.add("hidden");
    refreshAll();
  });

  // Cloud Save & Share modal bindings
  const cloudSaveModal = document.getElementById("cloudSaveModal");
  document.getElementById("btnOpenCloudSave").addEventListener("click", openCloudSaveModal);
  document.getElementById("btnCloseCloudSave").addEventListener("click", () => cloudSaveModal.classList.add("hidden"));
  document.getElementById("btnCancelCloudSave").addEventListener("click", () => cloudSaveModal.classList.add("hidden"));
  document.getElementById("btnTestCloudApi").addEventListener("click", testCloudConnection);
  document.getElementById("btnConfirmCloudSave").addEventListener("click", executeCloudSave);
  document.getElementById("btnCopyViewUrl").addEventListener("click", (e) => {
    copyTextToClipboard(document.getElementById("iptShareViewUrl").value, e.target, "已複製 ✓");
  });
  document.getElementById("btnCopyEditUrl").addEventListener("click", (e) => {
    copyTextToClipboard(document.getElementById("iptShareEditUrl").value, e.target, "已複製 ✓");
  });

  // Cloud Snapshot Library modal bindings
  const cloudListModal = document.getElementById("cloudListModal");
  document.getElementById("btnOpenCloudList").addEventListener("click", () => {
    cloudListModal.classList.remove("hidden");
    refreshCloudSnapshotList();
  });
  document.getElementById("btnCloseCloudList").addEventListener("click", () => cloudListModal.classList.add("hidden"));
  document.getElementById("btnDoneCloudList").addEventListener("click", () => cloudListModal.classList.add("hidden"));
  document.getElementById("btnRefreshCloudList").addEventListener("click", refreshCloudSnapshotList);

// Executive View Mode <-> Full Edit Mode two-way toggle
  document.getElementById("btnSwitchToEdit").addEventListener("click", () => {
    applyViewMode(false);
    refreshAll();
  });
  document.getElementById("btnSwitchToView").addEventListener("click", () => {
    applyViewMode(true);
    refreshAll();
  });

  // Check URL parameters for shared cloud snapshot (?share=...&ep=...&mode=view)
  const urlParams = new URLSearchParams(window.location.search);
  const shareId = urlParams.get("share");
  const epId = urlParams.get("ep");
  const modeParam = urlParams.get("mode");
  if (shareId) {
    const localCfg = loadLocalCloudConfig();
    const resolvedApiUrl = buildGasUrlFromDeploymentId(epId) || DEFAULT_CLOUD_API_URL || localCfg.apiUrl;
    if (resolvedApiUrl) {
      loadSnapshotFromCloud(resolvedApiUrl, shareId, modeParam === "view");
      return;
    } else {
      alert("分享網址缺少雲端端點參數 (ep)，請向分享者確認完整連結。");
    }
  }

  // Initialize clean empty workspace
  refreshAll();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
