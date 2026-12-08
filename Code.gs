/**
 * =========================================================
 * 2026 FGR-RPTAS 區域房型分析系統 — 個人 Google Drive 雲端儲存後端 (Code.gs)
 * 版本：v4.0（支援逐檔安全上傳 PDF/圖檔、快照清單管理與總監唯讀網址分享）
 * =========================================================
 *
 * 【初次部署 4 步驟】
 * 1. 前往 https://script.google.com/ 點選「新專案」，命名為「2026-FGR-RPTAS-Cloud」。
 * 2. 將本檔案全部貼上覆蓋預設的 Code.gs，並修改下方 ADMIN_KEY 為您自訂的管理密碼。
 * 3. 點選右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」：
 *    - 執行身分：我 (您的個人 Google 帳號)
 *    - 誰可以存取：所有人 (讓總監點開分享網址即可讀取，寫入與列表皆受管理密碼保護)
 * 4. 授權後複製產出的「網頁應用程式網址 (.../exec)」，貼回系統網頁的「儲存並分享網址」設定即可！
 */

// ★ 請務必修改為您自己的管理密碼（寫入、刪除與讀取快照列表時驗證用，切勿寫進公開 GitHub）
const ADMIN_KEY = "FGR2026_CHANGE_ME";

// 雲端硬碟自動建立之快照根目錄名稱（建立於您的「我的雲端硬碟」下）
const ROOT_FOLDER_NAME = "2026_FGR_RPTAS_雲端分享快照";

// ---------------------------------------------------------
// HTTP GET：供讀取單一分享快照 (load)、管理員讀取清單 (list)、連線測試 (ping)
// ---------------------------------------------------------
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || "ping";

    if (action === "ping") {
      return jsonResponse({
        ok: true,
        version: "4.0",
        message: "2026 FGR-RPTAS Google Drive 雲端後端連線正常"
      });
    }

    if (action === "load") {
      const snapshotId = String(params.id || "").trim();
      if (!snapshotId || !/^[A-Za-z0-9_\-]+$/.test(snapshotId)) {
        return jsonResponse({ ok: false, error: "無效的快照代碼 (id)" });
      }
      const folder = findSnapshotFolderById(snapshotId);
      if (!folder) {
        return jsonResponse({ ok: false, error: "找不到對應的雲端分析快照，可能已被移除或網址有誤。" });
      }
      const files = folder.getFilesByName("snapshot.json");
      if (!files.hasNext()) {
        return jsonResponse({ ok: false, error: "快照資料檔 (snapshot.json) 不完整或尚未儲存完成。" });
      }
      const text = files.next().getBlob().getDataAsString("UTF-8");
      const manifest = JSON.parse(text);
      return jsonResponse({ ok: true, snapshotId: snapshotId, manifest: manifest });
    }

    if (action === "list") {
      const key = String(params.key || "");
      if (key !== ADMIN_KEY) {
        return jsonResponse({ ok: false, error: "管理密碼錯誤，無法讀取雲端快照清單。" });
      }
      const root = getOrCreateRootFolder();
      const iter = root.getFolders();
      const list = [];
      while (iter.hasNext()) {
        const sub = iter.next();
        const desc = sub.getDescription();
        let meta = null;
        if (desc) {
          try { meta = JSON.parse(desc); } catch (err) { meta = null; }
        }
        if (meta && meta.snapshotId) {
          list.push(meta);
        } else {
          // Fallback: parse from folder name prefix
          const nameParts = sub.getName().split("__");
          list.push({
            snapshotId: nameParts[0],
            title: nameParts[1] || sub.getName(),
            regionSummary: "",
            savedAt: sub.getLastUpdated().toISOString(),
            unitCount: 0,
            reportCount: 0
          });
        }
      }
      list.sort(function(a, b) {
        return String(b.savedAt || "").localeCompare(String(a.savedAt || ""));
      });
      return jsonResponse({ ok: true, items: list });
    }

    return jsonResponse({ ok: false, error: "不支援的 GET action：" + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: "伺服器錯誤：" + err.message });
  }
}

// ---------------------------------------------------------
// HTTP POST：寫入作業（全部強制驗證 ADMIN_KEY）
// 前端以 Content-Type: text/plain;charset=utf-8 送出避免 CORS preflight
// ---------------------------------------------------------
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: "未收到請求內容 (empty postData)" });
    }
    const payload = JSON.parse(e.postData.contents);
    const apiKey = String(payload.apiKey || "");
    if (apiKey !== ADMIN_KEY) {
      return jsonResponse({ ok: false, error: "管理密碼驗證失敗，請確認網頁端密碼與 Code.gs 的 ADMIN_KEY 一致。" });
    }

    const action = payload.action;

    // 1. 初始化快照資料夾
    if (action === "initSnapshot") {
      const root = getOrCreateRootFolder();
      const snapshotId = payload.snapshotId && /^[A-Za-z0-9_\-]+$/.test(payload.snapshotId)
        ? payload.snapshotId
        : generateSnapshotId();
      const safeTitle = sanitizeFileName(payload.title || "未命名區域分析").slice(0, 40);
      const folderName = snapshotId + "__" + safeTitle;

      let folder = findSnapshotFolderById(snapshotId);
      if (!folder) {
        folder = root.createFolder(folderName);
      } else {
        folder.setName(folderName);
      }
      return jsonResponse({
        ok: true,
        snapshotId: snapshotId,
        folderId: folder.getId(),
        folderName: folder.getName()
      });
    }

    // 2. 逐檔上傳《房型檢核報表》PDF / 家配圖至該快照資料夾
    if (action === "uploadFile") {
      const folderId = String(payload.folderId || "").trim();
      const fileName = sanitizeFileName(payload.fileName || "report.pdf");
      const mimeType = String(payload.mimeType || "application/pdf");
      const base64Data = String(payload.base64Data || "");
      if (!folderId || !base64Data) {
        return jsonResponse({ ok: false, error: "缺少 folderId 或檔案資料" });
      }
      const folder = DriveApp.getFolderById(folderId);
      // Remove duplicate file with same name in this snapshot folder if exists
      const oldFiles = folder.getFilesByName(fileName);
      while (oldFiles.hasNext()) {
        oldFiles.next().setTrashed(true);
      }
      const bytes = Utilities.base64Decode(base64Data);
      const blob = Utilities.newBlob(bytes, mimeType, fileName);
      const created = folder.createFile(blob);

      // 設為「知道連結的使用者可檢視」，讓總監在右側 iframe 無需額外權限即可流暢預覽 PDF 平面圖
      created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

      const fid = created.getId();
      return jsonResponse({
        ok: true,
        fileId: fid,
        fileName: created.getName(),
        previewUrl: "https://drive.google.com/file/d/" + fid + "/preview",
        viewUrl: "https://drive.google.com/file/d/" + fid + "/view"
      });
    }

    // 3. 儲存核心快照設定與分析數據 (snapshot.json)
    if (action === "saveManifest") {
      const folderId = String(payload.folderId || "").trim();
      const snapshotId = String(payload.snapshotId || "").trim();
      const manifest = payload.manifest;
      if (!folderId || !snapshotId || !manifest) {
        return jsonResponse({ ok: false, error: "缺少 folderId、snapshotId 或 manifest 內容" });
      }
      const folder = DriveApp.getFolderById(folderId);
      const oldManifests = folder.getFilesByName("snapshot.json");
      while (oldManifests.hasNext()) {
        oldManifests.next().setTrashed(true);
      }

      const savedAt = new Date().toISOString();
      manifest.snapshotId = snapshotId;
      manifest.savedAt = savedAt;

      const jsonStr = JSON.stringify(manifest, null, 2);
      const blob = Utilities.newBlob(jsonStr, "application/json", "snapshot.json");
      folder.createFile(blob);

      // 寫入輕量摘要至資料夾備註，加速快照清單查詢
      const summaryMeta = {
        snapshotId: snapshotId,
        title: manifest.title || "未命名區域分析",
        regionSummary: manifest.regionSummary || "",
        savedAt: savedAt,
        unitCount: (manifest.rawRows || []).length,
        reportCount: (manifest.reportFiles || []).length
      };
      folder.setDescription(JSON.stringify(summaryMeta));

      return jsonResponse({
        ok: true,
        snapshotId: snapshotId,
        savedAt: savedAt,
        summary: summaryMeta
      });
    }

    // 4. 刪除快照（移至雲端硬碟垃圾桶，可於 30 天內復原）
    if (action === "deleteSnapshot") {
      const snapshotId = String(payload.snapshotId || "").trim();
      if (!snapshotId) {
        return jsonResponse({ ok: false, error: "缺少 snapshotId" });
      }
      const folder = findSnapshotFolderById(snapshotId);
      if (!folder) {
        return jsonResponse({ ok: false, error: "找不到該快照資料夾" });
      }
      folder.setTrashed(true);
      return jsonResponse({ ok: true, deletedId: snapshotId });
    }

    return jsonResponse({ ok: false, error: "不支援的 POST action：" + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: "寫入失敗：" + err.message });
  }
}

// ---------------------------------------------------------
// 輔助函式
// ---------------------------------------------------------
function getOrCreateRootFolder() {
  const iter = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  if (iter.hasNext()) return iter.next();
  return DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function findSnapshotFolderById(snapshotId) {
  const root = getOrCreateRootFolder();
  const iter = root.getFolders();
  const prefix = snapshotId + "__";
  while (iter.hasNext()) {
    const f = iter.next();
    if (f.getName() === snapshotId || f.getName().indexOf(prefix) === 0) {
      return f;
    }
  }
  return null;
}

function generateSnapshotId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = ("0" + (now.getMonth() + 1)).slice(-2);
  const d = ("0" + now.getDate()).slice(-2);
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let rand = "";
  for (let i = 0; i < 8; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return "fgr_" + y + m + d + "_" + rand;
}

function sanitizeFileName(name) {
  return String(name || "unnamed").replace(/[\\/:*?"<>|]/g, "_").trim();
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
