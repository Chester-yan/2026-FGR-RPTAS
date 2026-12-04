/* =========================================================
   2026 FGR-RPTAS 區域房型分析系統 — 核心運算與視覺化引擎 (script.js)
   三檔分離架構版：對齊 2026 FGR 修訂版第一至第六階段規範
   ========================================================= */

// ---------------------------------------------------------
// 1. 內建信義五案 27 戶實證完稿資料（100% 對齊實體檢核報表）
// ---------------------------------------------------------
const VERIFIED_XINYI_27 = [
  {
    "project": "新濠信義",
    "unit": "A2、A6戶",
    "floor": "2～12F",
    "area": "9.75 ～ 10.36 坪",
    "room": "1房1廳1衛",
    "unitPrice": 154.46,
    "totalPrice": "1,410 ～ 1,718 萬",
    "scoreStr": "23.8 / 37.8",
    "qtyStr": "14/22",
    "rate": 63.64,
    "monthlyUnits": 2.75,
    "months": 5.1,
    "speed": 12.48,
    "share": 32.35,
    "ratioStr": "22/68戶",
    "note": "A2(9.75坪)、A6(10.36坪)各11戶，全案最低總價門檻（分數採A2）。已售14戶（A2售8、A6售6，皆無車位），餘8戶待售。"
  },
  {
    "project": "新濠信義",
    "unit": "A1、A7戶",
    "floor": "2～12F",
    "area": "19.65 ～ 20.19 坪",
    "room": "1+1房1廳1衛",
    "unitPrice": 151.11,
    "totalPrice": "2,872 ～ 3,212 萬",
    "scoreStr": "80.3 / 52.1",
    "qtyStr": "3/22",
    "rate": 13.64,
    "monthlyUnits": 0.59,
    "months": 5.1,
    "speed": 2.67,
    "share": 32.35,
    "ratioStr": "22/68戶",
    "note": "A1(19.65坪)、A7(20.19坪)各11戶（分數採A1；實登原列2房1衛）。已售3戶（A7售2、A1售1，皆無車位），餘19戶待售。"
  },
  {
    "project": "新濠信義",
    "unit": "A3、A5戶",
    "floor": "2～12F",
    "area": "26.58 ～ 26.68 坪",
    "room": "2房2廳2衛",
    "unitPrice": 142.31,
    "totalPrice": "3,716 ～ 3,836 萬",
    "scoreStr": "90.8 / 55.0",
    "qtyStr": "3/22",
    "rate": 13.64,
    "monthlyUnits": 0.59,
    "months": 5.1,
    "speed": 2.67,
    "share": 32.35,
    "ratioStr": "22/68戶",
    "note": "A5(26.58坪)、A3(26.68坪)各11戶，全案最高評分（分數採A3）。已售3戶皆為A5（已剝離B3車位7.37坪），A3未揭露，餘19戶待售。"
  },
  {
    "project": "樂揚映白",
    "unit": "雙衛兩房 (B戶)",
    "floor": "3～11F",
    "area": "31.22坪",
    "room": "2房2廳2衛",
    "unitPrice": 106.23,
    "totalPrice": "3,150 ～ 3,620 萬",
    "scoreStr": "65.8 / 46.3",
    "qtyStr": "6/9",
    "rate": 66.67,
    "monthlyUnits": 0.71,
    "months": 8.5,
    "speed": 7.86,
    "share": 21.43,
    "ratioStr": "9/42戶",
    "note": "已售 6 戶（3F: 112/06、4F: 112/06、5F: 112/06、6F: 112/06、9F: 112/06、11F: 112/05）；其餘 3 戶（7～8F、10F）為地主分回或保留。"
  },
  {
    "project": "樂揚映白",
    "unit": "標準兩房 (C戶)",
    "floor": "2～11F",
    "area": "27.25坪",
    "room": "2房2廳1衛",
    "unitPrice": 109.45,
    "totalPrice": "2,710 ～ 3,200 萬",
    "scoreStr": "70.8 / 50.2",
    "qtyStr": "7/10",
    "rate": 70.0,
    "monthlyUnits": 0.83,
    "months": 8.5,
    "speed": 8.26,
    "share": 23.81,
    "ratioStr": "10/42戶",
    "note": "已售 7 戶（2F: 112/04、3F: 112/04、4F: 112/03、8F: 112/03、9F: 112/04、10F: 112/04、11F: 112/05）；其餘 3 戶（5～7F）為地主分回或保留。"
  },
  {
    "project": "緻信義",
    "unit": "標準套房 (A戶)",
    "floor": "4F-A、12-14F-A、15F-A",
    "area": "11.28 ～ 11.42 坪",
    "room": "1房0廳1衛",
    "unitPrice": 170.07,
    "totalPrice": "1,899 ~ 1,960 萬",
    "scoreStr": "63.7 / 46.1",
    "qtyStr": "5/5",
    "rate": 100.0,
    "monthlyUnits": 0.14,
    "months": 35.0,
    "speed": 2.86,
    "share": 8.93,
    "ratioStr": "5/56戶",
    "note": "全數完銷（4F-A: 113/08、12F-A: 113/07、13F-A: 113/06、14F-A: 113/07、15F-A: 113/09）。"
  },
  {
    "project": "緻信義",
    "unit": "東南角二房 (F戶)",
    "floor": "2F-F、4F-F、12-14F-F、15F-D",
    "area": "17.87 ～ 18.50 坪",
    "room": "1+1房1廳1衛",
    "unitPrice": 165.51,
    "totalPrice": "2,909 ~ 3,020 萬",
    "scoreStr": "43.0 / 48.1",
    "qtyStr": "5/6",
    "rate": 83.33,
    "monthlyUnits": 0.14,
    "months": 35.0,
    "speed": 2.38,
    "share": 10.71,
    "ratioStr": "6/56戶",
    "note": "已售 5 戶（4F-F: 114/04、12F-F: 113/09、13F-F: 113/09、14F-F: 114/03、15F-D: 113/06）；僅 2F-F 在售。"
  },
  {
    "project": "緻信義",
    "unit": "單面採光一房 (E戶)",
    "floor": "4F-E、12-14F-E",
    "area": "14.41 坪",
    "room": "1房1廳1衛",
    "unitPrice": 165.81,
    "totalPrice": "2,368 ~ 2,400 萬",
    "scoreStr": "60.0 / 49.3",
    "qtyStr": "3/4",
    "rate": 75.0,
    "monthlyUnits": 0.09,
    "months": 35.0,
    "speed": 2.14,
    "share": 7.14,
    "ratioStr": "4/56戶",
    "note": "已售 3 戶（4F-E: 113/07、12F-E: 113/06、14F-E: 113/06）；13F-E 於 113/10/16 辦理全部解約。"
  },
  {
    "project": "緻信義",
    "unit": "邊間一房 (B戶)",
    "floor": "4F-B、7F-B、11-14F-B",
    "area": "15.95 坪",
    "room": "1房1廳1衛",
    "unitPrice": 165.12,
    "totalPrice": "2,630 ~ 2,640 萬",
    "scoreStr": "56.8 / 46.1",
    "qtyStr": "3/6",
    "rate": 50.0,
    "monthlyUnits": 0.09,
    "months": 35.0,
    "speed": 1.43,
    "share": 10.71,
    "ratioStr": "6/56戶",
    "note": "已售 3 戶（11F-B: 113/10、12F-B: 113/12、14F-B: 114/02）；4F-B、7F-B、13F-B 在售。"
  },
  {
    "project": "緻信義",
    "unit": "標準三房 (C戶)",
    "floor": "4F-C、7F-C、11-14F-C",
    "area": "30.11 坪",
    "room": "3房2廳2衛",
    "unitPrice": 162.82,
    "totalPrice": "4,818 ~ 4,988 萬",
    "scoreStr": "58.5 / 52.1",
    "qtyStr": "2/6",
    "rate": 33.33,
    "monthlyUnits": 0.06,
    "months": 35.0,
    "speed": 0.95,
    "share": 10.71,
    "ratioStr": "6/56戶",
    "note": "已售 2 戶（13F-C: 114/02 關係戶、14F-C: 113/11）；4F-C、7F-C、11F-C、12F-C 在售。"
  },
  {
    "project": "緻信義",
    "unit": "加長玄關套房 (A戶)",
    "floor": "3F-A、5F-A、7F-A、8-10F-A、11F-A",
    "area": "14.08 坪",
    "room": "1房0廳1衛",
    "unitPrice": 168.38,
    "totalPrice": "2,368 ~ 2,373 萬",
    "scoreStr": "68.8 / 49.3",
    "qtyStr": "2/7",
    "rate": 28.57,
    "monthlyUnits": 0.06,
    "months": 35.0,
    "speed": 0.82,
    "share": 12.5,
    "ratioStr": "7/56戶",
    "note": "已售 2 戶（7F-A: 113/06、11F-A: 113/06）；3F-A、5F-A、8-10F-A 在售。"
  },
  {
    "project": "緻信義",
    "unit": "南向二房 (D戶)",
    "floor": "4F-D、12-14F-D",
    "area": "18.21 坪",
    "room": "2房1廳1衛",
    "unitPrice": 163.67,
    "totalPrice": "2,980 萬",
    "scoreStr": "66.8 / 49.3",
    "qtyStr": "1/4",
    "rate": 25.0,
    "monthlyUnits": 0.03,
    "months": 35.0,
    "speed": 0.71,
    "share": 7.14,
    "ratioStr": "4/56戶",
    "note": "已售 1 戶（14F-D: 114/05）；4F-D、12-13F-D 在售。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "2+1房 (標準A1戶)",
    "floor": "3～5F、15F",
    "area": "33.53 坪",
    "room": "2房2廳2衛",
    "unitPrice": 156.45,
    "totalPrice": "5,100 ～ 5,633 萬",
    "scoreStr": "83.1 / 55.0",
    "qtyStr": "4/4",
    "rate": 100.0,
    "monthlyUnits": 0.11,
    "months": 35.7,
    "speed": 2.8,
    "share": 3.25,
    "ratioStr": "4/123戶",
    "note": "標準A1戶。15F客廳多一根結構柱；原15F解約後已於115/04/08重售，4戶全數完銷。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "景觀2+1房 (A1戶)",
    "floor": "18～24F",
    "area": "34.52 ～ 34.53 坪",
    "room": "2+1房2廳2衛",
    "unitPrice": 171.44,
    "totalPrice": "5,782 ～ 6,076 萬",
    "scoreStr": "71.0 / 56.6",
    "qtyStr": "6/7",
    "rate": 85.71,
    "monthlyUnits": 0.17,
    "months": 35.7,
    "speed": 2.4,
    "share": 5.69,
    "ratioStr": "7/123戶",
    "note": "高樓層標準A1戶。已售6戶（19～24F），餘18F待售。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "景觀兩房 (A2戶)",
    "floor": "18～24F",
    "area": "28.86 坪",
    "room": "1+1房2廳2衛",
    "unitPrice": 181.0,
    "totalPrice": "5,089 ～ 5,340 萬",
    "scoreStr": "86.6 / 56.9",
    "qtyStr": "6/7",
    "rate": 85.71,
    "monthlyUnits": 0.17,
    "months": 35.7,
    "speed": 2.4,
    "share": 5.69,
    "ratioStr": "7/123戶",
    "note": "高樓層A2戶，面積放大至28.86坪。已售6戶（19～24F），餘18F待售。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "2+1房 (A5戶)",
    "floor": "3～15F",
    "area": "32.88 坪",
    "room": "3房2廳2衛",
    "unitPrice": 155.89,
    "totalPrice": "4,968 ～ 5,249 萬",
    "scoreStr": "73.3 / 52.1",
    "qtyStr": "11/13",
    "rate": 84.62,
    "monthlyUnits": 0.31,
    "months": 35.7,
    "speed": 2.37,
    "share": 10.57,
    "ratioStr": "13/123戶",
    "note": "中低樓層主力戶型。已售11戶（3～6F、9～15F），餘7F、8F待售。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "兩房 (標準A3戶)",
    "floor": "3～6F、15F",
    "area": "25.64 坪",
    "room": "1+1房2廳1衛",
    "unitPrice": 157.11,
    "totalPrice": "4,003 ～ 4,067 萬",
    "scoreStr": "78.7 / 52.1",
    "qtyStr": "4/5",
    "rate": 80.0,
    "monthlyUnits": 0.11,
    "months": 35.7,
    "speed": 2.24,
    "share": 4.07,
    "ratioStr": "5/123戶",
    "note": "標準A3戶。15F客廳多一根結構柱；6F於113/08/01解約後已於113/08/10重售，餘15F待售。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "一房 (A9戶)",
    "floor": "3～6F、15F",
    "area": "19.90 坪",
    "room": "1+1房2廳1衛",
    "unitPrice": 155.78,
    "totalPrice": "3,057 ～ 3,176 萬",
    "scoreStr": "50.1 / 52.1",
    "qtyStr": "3/5",
    "rate": 60.0,
    "monthlyUnits": 0.08,
    "months": 35.7,
    "speed": 1.68,
    "share": 4.07,
    "ratioStr": "5/123戶",
    "note": "僅存在於此五層，7～14F已與A3戶合併。已售3戶（4～6F），15F於115/03/23解約、3F於115/06/03解約。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "一房 (A2戶)",
    "floor": "3～15F",
    "area": "16.58 坪",
    "room": "1房1廳1衛",
    "unitPrice": 159.06,
    "totalPrice": "2,583 ～ 2,690 萬",
    "scoreStr": "75.5 / 46.1",
    "qtyStr": "7/13",
    "rate": 53.85,
    "monthlyUnits": 0.2,
    "months": 35.7,
    "speed": 1.51,
    "share": 10.57,
    "ratioStr": "13/123戶",
    "note": "全案總價最低戶型門檻。已售7戶（3～6F、8F、10～11F），15F於115/03/23解約。"
  },
  {
    "project": "華誼信義-閱明",
    "unit": "一房 (A6戶)",
    "floor": "3～15F",
    "area": "17.94 坪",
    "room": "1+1房1廳1衛",
    "unitPrice": 161.91,
    "totalPrice": "2,849 ～ 2,942 萬",
    "scoreStr": "70.8 / 48.9",
    "qtyStr": "7/13",
    "rate": 53.85,
    "monthlyUnits": 0.2,
    "months": 35.7,
    "speed": 1.51,
    "share": 10.57,
    "ratioStr": "13/123戶",
    "note": "標準A6一房戶。已售7戶（4～6F、12～15F）；4F解約後已於114/09/26重售，11F於113/11/25解約。"
  },
  {
    "project": "華誼信義-閱翠",
    "unit": "長型一房 (F戶)",
    "floor": "3～12F、15F",
    "area": "16.97 ～ 16.98 坪",
    "room": "1房1廳1衛",
    "unitPrice": 170.33,
    "totalPrice": "2,804 ～ 2,960 萬",
    "scoreStr": "78.5 / 49.3",
    "qtyStr": "10/11",
    "rate": 90.91,
    "monthlyUnits": 0.41,
    "months": 24.2,
    "speed": 3.76,
    "share": 8.59,
    "ratioStr": "11/127戶",
    "note": "標準F戶存在於3～12F及15F，共11戶。13～14F之F戶已被G戶合併。已售10戶，總價壓在3,000萬內，無車位。"
  },
  {
    "project": "華誼信義-閱翠",
    "unit": "精品一房 (B戶)",
    "floor": "4～10F、15F",
    "area": "15.43 坪",
    "room": "1房1廳1衛",
    "unitPrice": 170.25,
    "totalPrice": "2,603 ～ 2,651 萬",
    "scoreStr": "82.6 / 46.1",
    "qtyStr": "4/8",
    "rate": 50.0,
    "monthlyUnits": 0.17,
    "months": 24.2,
    "speed": 2.07,
    "share": 6.25,
    "ratioStr": "8/127戶",
    "note": "標準B戶存在於4～10F及15F，共8戶。3F及11～14F之B戶已被A戶合併。已售4戶，為全案總價最低門檻，無車位。"
  },
  {
    "project": "華誼信義-閱翠",
    "unit": "景觀兩房 (C、D戶，含23-24F C戶)",
    "floor": "17～24F",
    "area": "37.93 ～ 38.10 坪",
    "room": "2房2廳2衛",
    "unitPrice": 175.66,
    "totalPrice": "6,470 ～ 6,839 萬",
    "scoreStr": "75.2 / 56.6",
    "qtyStr": "5/14",
    "rate": 35.71,
    "monthlyUnits": 0.21,
    "months": 24.2,
    "speed": 1.48,
    "share": 10.94,
    "ratioStr": "14/127戶",
    "note": "17～22F之C、D戶(12戶)及23～24F之C戶(2戶)，共14戶。格局與獨立玄關相同。已售5戶(含C-23F)。"
  },
  {
    "project": "華誼信義-閱翠",
    "unit": "邊間兩房 (A、B戶，含23-24F A戶)",
    "floor": "17～24F",
    "area": "36.56 ～ 36.66 坪",
    "room": "2房2廳2衛",
    "unitPrice": 178.38,
    "totalPrice": "6,463 ～ 6,618 萬",
    "scoreStr": "85.2 / 56.6",
    "qtyStr": "4/14",
    "rate": 28.57,
    "monthlyUnits": 0.17,
    "months": 24.2,
    "speed": 1.18,
    "share": 10.94,
    "ratioStr": "14/127戶",
    "note": "17～22F之A、B戶(12戶)及23～24F之A戶(2戶)，共14戶。格局與玄關相同。已售4戶(含A-23F)。"
  },
  {
    "project": "華誼信義-閱翠",
    "unit": "景觀兩房 (C、E戶)",
    "floor": "4～15F",
    "area": "38.73 坪",
    "room": "2房2廳2衛",
    "unitPrice": 164.78,
    "totalPrice": "6,324 ～ 6,421 萬",
    "scoreStr": "92.4 / 56.6",
    "qtyStr": "4/24",
    "rate": 16.67,
    "monthlyUnits": 0.17,
    "months": 24.2,
    "speed": 0.69,
    "share": 18.75,
    "ratioStr": "24/127戶",
    "note": "C、E戶格局對稱相同，各12戶共24戶。配置雙衛(主衛四件式)。已售4戶(皆C戶，扣車位純總價約6,324～6,421萬)。"
  },
  {
    "project": "華誼信義-閱翠",
    "unit": "邊間兩房 (A戶)",
    "floor": "4～10F、15F",
    "area": "38.51 坪",
    "room": "2房2廳2衛",
    "unitPrice": 162.4,
    "totalPrice": "6,254 萬",
    "scoreStr": "102.6 / 56.6",
    "qtyStr": "1/8",
    "rate": 12.5,
    "monthlyUnits": 0.04,
    "months": 24.2,
    "speed": 0.52,
    "share": 6.25,
    "ratioStr": "8/127戶",
    "note": "標準A戶僅存在於4～10F及15F，共8戶。3F、11～14F已與B戶合併。已售1戶(A-5F，扣車純總價6,254萬)。"
  },
  {
    "project": "華誼信義-閱翠",
    "unit": "邊間兩房 (G戶)",
    "floor": "3～12F、15F",
    "area": "39.89 坪",
    "room": "2房2廳2衛",
    "unitPrice": 165.89,
    "totalPrice": "6,618 萬",
    "scoreStr": "102.6 / 56.6",
    "qtyStr": "1/11",
    "rate": 9.09,
    "monthlyUnits": 0.04,
    "months": 24.2,
    "speed": 0.38,
    "share": 8.59,
    "ratioStr": "11/127戶",
    "note": "標準G戶僅存在於3～12F及15F(15F多斜撐)，共11戶。13～14F已與F戶合併。已售1戶(G-7F，115/09/06成交，面積39.89坪無車位)；G-10F曾售出但已於113/11解約(不計入)。"
  }
];

// ---------------------------------------------------------
// 2. 系統常數、配色與全域狀態
// ---------------------------------------------------------
const PROJECT_COLORS = [
  "#2E6F40", "#2563EB", "#D97706", "#7C3AED",
  "#DC2626", "#0891B2", "#B45309", "#4F46E5"
];

const QUADRANT_META = {
  Q1: {
    name: "第一象限：標竿熱銷區",
    short: "標竿熱銷",
    color: "#10B981",
    bg: "rgba(16, 185, 129, 0.08)",
    badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-300",
    advice: "產品力與總價帶精準命中剛需甜蜜點。可作為同區新案排圖原型，定價具備 5%~10% 工學溢價測試空間。"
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
    advice: "空間未達動態及格線且去化遲緩（常見暗廳、衛浴或臥室觸發 not ok 歸零）。前端排圖應直接退件重劃，既有庫存需搭配實質讓利。"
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
  labelMode: "compact",
  zoomMode: "auto",
  quadFilter: "ALL",
  sortKey: "achieveRate",
  sortAsc: false,
  selectedUnitId: null,
  chartInstance: null,
  lastComputed: null
};

// ---------------------------------------------------------
// 3. 數值、檔名與結構化欄位清洗工具
// ---------------------------------------------------------
function cleanProjectNameFromFilename(filename) {
  let s = String(filename || "未命名建案").replace(/\.[^.]+$/, "");
  s = s.replace(/^\d{6,8}[\s_\-]*/g, "");
  s = s.replace(/[\s_\-]*(各房型分析表|房型分析表|各房型分析|房型分析|完稿版|修訂版|系統匯入版|完稿匯入版)+/g, "");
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
  // Recover ISO date strings like 2026-05-05 (Excel auto-converted 5/5)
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
    // Excel stores 12.48% as 0.1248; normalize small decimals <= 1.0 (or <= 1.5 for rate)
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

function shortenProjectName(name) {
  let s = String(name || "").trim();
  if (s.includes("華誼信義-")) return s.replace("華誼信義-", "");
  if (s.includes("華誼信義")) return s.replace("華誼信義", "").replace(/^[-\s]+/, "") || "華誼";
  if (s.length > 4) return s.slice(0, 4);
  return s;
}

function extractShortUnitCode(unitStr, floorStr) {
  const u = String(unitStr || "").trim();
  const f = String(floorStr || "").trim();
  // Prefer parenthetical code e.g. 雙衛兩房 (B戶) -> B, 景觀兩房 (C、E戶) -> C/E
  const paren = u.match(/[（(]([^）)]+)[）)]/);
  let code = paren ? paren[1] : u;
  code = code.replace(/含\d+[-～~]\d+F[^）)]*/g, "");
  code = code.replace(/標準|戶/g, "").replace(/[、，,]/g, "/").replace(/\s+/g, "").trim();
  if (code.length > 8) code = code.slice(0, 8);
  // Append brief floor hint only when needed during disambiguation
  const floorHint = (f.match(/\d+F/) || [""])[0];
  return { code: code || u.slice(0, 6), floorHint };
}

// ---------------------------------------------------------
// 4. 嚴格表頭優先序對應（先鎖定備註欄避免欄位覆蓋）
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

  // Step 1: Lock 備註 column FIRST so its text never collides with 戶型/狀態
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
// 5. 結構化單筆紀錄建置與稽核判定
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

  // Structural classification (strictly from unit/room/floor — NEVER free-text note!)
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
    isOutlierUnit
  };
}

function ingestTableMatrix(rows2d, defaultProjectName) {
  if (!rows2d || rows2d.length < 2) return 0;
  // Find first non-empty header row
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
  return added;
}

// ---------------------------------------------------------
// 6. 篩選、基準線與四象限計算引擎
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

  for (const r of state.rawRows) {
    // Stage 1 binary segmentation check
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
    } else if (r.achieveRate === null) {
      status = "MISSING";
      reason = r.actualScore !== null ? "有實得分、缺少動態及格分（請補實得/及格）" : "尚未評分（缺漏分數）";
      counts.missing++;
    } else if ((r.soldCount !== null && r.soldCount <= 0) || (r.speed <= 0 && r.rate <= 0)) {
      status = "MISSING";
      reason = "未成交戶（去化動能為 0）";
      counts.missing++;
    } else if (state.isolateOutliers && r.isOutlierUnit) {
      status = "OUTLIER";
      reason = "露臺 / 1F / 單月爆量極端戶（已隔離不計基準線）";
      counts.outliers++;
    }

    auditRows.push({ ...r, segLabel, status, reason });

    // Apply Stage 1 & Room/Project Filters for chart plotting
    const segPass = state.segment === "ALL" || segLabel === state.segment;
    const roomPass = state.selectedRooms.has(r.roomGroup);
    const projPass = state.selectedProjects.has(r.project);

    if (segPass && roomPass && projPass) {
      if (status === "VALID") {
        eligibleBase.push({ ...r, segLabel, isPlottedOutlier: false });
      } else if (status === "OUTLIER" && state.showOutliers && r.achieveRate !== null) {
        plottedOutliers.push({ ...r, segLabel, isPlottedOutlier: true });
      }
    }
  }

  counts.valid = eligibleBase.length;

  // Compute Benchmark Lines strictly from eligibleBase (excluding isolated outliers)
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

  // Generate disambiguated compact labels
  const labelCounts = {};
  allPlotted.forEach(item => {
    const shortP = shortenProjectName(item.project);
    const { code } = extractShortUnitCode(item.unit, item.floor);
    const baseLbl = `${shortP} ${code}`;
    labelCounts[baseLbl] = (labelCounts[baseLbl] || 0) + 1;
  });

  allPlotted.forEach(item => {
    const shortP = shortenProjectName(item.project);
    const { code, floorHint } = extractShortUnitCode(item.unit, item.floor);
    const baseLbl = `${shortP} ${code}`;
    item.shortUnit = (labelCounts[baseLbl] > 1 && floorHint) ? `${code}(${floorHint})` : code;
    item.compactLabel = (labelCounts[baseLbl] > 1 && floorHint) ? `${shortP} ${code}(${floorHint})` : baseLbl;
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

  return { counts, auditRows, plottedBase, plottedExtra, allPlotted, xBench, yBench, kpi, qCounts };
}

// ---------------------------------------------------------
// 7. Chart.js 自訂插件：四象限底色、基準線、建議帶與 2D 防重疊標籤
// ---------------------------------------------------------
const fgrMatrixPlugin = {
  id: "fgrMatrixPlugin",
  beforeDatasetsDraw(chart) {
    const comp = state.lastComputed;
    if (!comp) return;
    const { ctx, chartArea, scales } = chart;
    if (!chartArea || !scales.x || !scales.y) return;

    const { left, right, top, bottom } = chartArea;
    const xLine = Math.min(Math.max(scales.x.getPixelForValue(comp.xBench), left), right);
    const yLine = Math.min(Math.max(scales.y.getPixelForValue(100), top), bottom);

    ctx.save();
    // Crisp pure white background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, chart.width, chart.height);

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

    // Benchmark Dashed Lines (X = dynamic benchmark, Y = fixed 100%)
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

    ctx.restore();
  },

  afterDatasetsDraw(chart) {
    if (state.labelMode === "none") return;
    const comp = state.lastComputed;
    if (!comp || !comp.allPlotted.length) return;
    const { ctx, chartArea } = chart;
    if (!chartArea) return;

    const { left, right, top, bottom } = chartArea;
    ctx.save();
    ctx.font = "600 11px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";

    // Gather visible points and initialize label boxes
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
        const text = state.labelMode === "unitOnly" ? rawPt.rec.shortUnit : rawPt.rec.compactLabel;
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
      // Clamp back inside chartArea
      for (const b of boxes) {
        b.x = Math.max(left + 2, Math.min(b.x, right - b.w - 2));
        b.y = Math.max(top + 22, Math.min(b.y, bottom - b.h - 22));
      }
    }

    // Draw subtle leader lines & white pill labels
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

      // White pill badge
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.strokeStyle = "rgba(157, 192, 139, 0.85)";
      ctx.lineWidth = 1;
      const rad = 4;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, rad);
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

function renderProjectTags() {
  const el = document.getElementById("projectTagList");
  const colorMap = getProjectColorMap();
  const counts = {};
  state.rawRows.forEach(r => { counts[r.project] = (counts[r.project] || 0) + 1; });
  const projs = Object.keys(counts);

  if (!projs.length) {
    el.innerHTML = `<span class="text-xs fgr-muted">尚未匯入任何建案資料，可拖曳 Excel 檔或點擊右上角載入完稿示範資料。</span>`;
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
      refreshAll();
    });
  });

  el.querySelectorAll(".proj-remove-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = btn.dataset.proj;
      state.rawRows = state.rawRows.filter(r => r.project !== p);
      state.selectedProjects.delete(p);
      refreshAll();
    });
  });
}

function renderFilterChips() {
  const rooms = [...new Set(state.rawRows.map(r => r.roomGroup))].sort();
  const rEl = document.getElementById("roomFilterList");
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

  const colorMap = getProjectColorMap();
  const projs = [...new Set(state.rawRows.map(r => r.project))];
  const pEl = document.getElementById("projectFilterList");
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

function renderAudit(comp) {
  document.getElementById("auditTotal").textContent = comp.counts.total;
  document.getElementById("auditValid").textContent = comp.counts.valid;
  document.getElementById("auditCancel").textContent = comp.counts.cancelled;
  document.getElementById("auditOutlier").textContent = comp.counts.outliers;
  document.getElementById("auditMissing").textContent = comp.counts.missing;

  const tbody = document.getElementById("auditTableBody");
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
      refreshAll();
    });
  });
}

function renderKPIs(comp) {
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

  const xMaxData = points.length ? Math.max(...points.map(p => p.x)) : 5;
  const yMinData = points.length ? Math.min(...points.map(p => p.y)) : 60;
  const yMaxData = points.length ? Math.max(...points.map(p => p.y)) : 180;

  let xAxisMax = Math.max(comp.xBench * 1.6, xMaxData * 1.15, 3);
  if (state.zoomMode === "focus" && state.xMetric === "speed") {
    xAxisMax = 4.5;
  }

  const yAxisMin = Math.max(0, Math.floor((Math.min(yMinData, 85) - 10) / 10) * 10);
  const yAxisMax = Math.ceil((Math.max(yMaxData, 160) + 12) / 10) * 10;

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
      layout: { padding: { top: 22, right: 18, bottom: 6, left: 6 } },
      scales: {
        x: {
          min: 0,
          max: Number(xAxisMax.toFixed(2)),
          title: {
            display: true,
            text: getXAxisTitle(),
            color: "#40513B",
            font: { size: 12, weight: "700" }
          },
          grid: { color: "rgba(157, 192, 139, 0.25)" },
          ticks: { color: "#5A6D53" }
        },
        y: {
          min: yAxisMin,
          max: yAxisMax,
          title: {
            display: true,
            text: "及格基準達成率 (%) — 衡量室內格局工學品質",
            color: "#40513B",
            font: { size: 12, weight: "700" }
          },
          grid: { color: "rgba(157, 192, 139, 0.25)" },
          ticks: {
            color: "#5A6D53",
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
              return [
                `象限歸屬：${qm.name}`,
                `及格達成率：${rec.achieveRate.toFixed(1)}%（實得 ${rec.actualScore} / 及格 ${rec.passScore}）`,
                `去化動能：${rec.speed.toFixed(2)}%/月｜${rec.monthlyUnits.toFixed(2)} 戶/月｜已售 ${rec.qtyStr}`,
                `純房屋總價：${rec.pureTotalMid ? Math.round(rec.pureTotalMid).toLocaleString() + " 萬" : "—"}（單價 ${rec.unitPrice ? rec.unitPrice.toFixed(2) + " 萬/坪" : "—"}）`,
                `純建物坪數：${rec.areaRaw}`
              ];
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
    el.innerHTML = `<div class="h-full flex items-center justify-center text-center fgr-muted py-10">點擊左側矩陣任一氣泡，或下方 PM 診斷總表任一列，即可檢視該戶詳細量化數據與業務決策建議。</div>`;
    return;
  }
  const qm = QUADRANT_META[rec.quadrant];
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
        <div class="text-[10px] fgr-muted">及格基準達成率</div>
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
      <div class="text-[11px] font-bold fgr-title mb-1">第六階段 PM 業務決策對策</div>
      <p class="text-xs leading-relaxed fgr-title">${qm.advice}</p>
    </div>

    ${rec.note ? `<div class="text-[11px] fgr-muted leading-relaxed pt-1 border-t fgr-border-soft"><strong>實登 / 格局備註：</strong>${escapeHtml(rec.note)}</div>` : ""}
  `;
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
    tbody.innerHTML = `<tr><td colspan="10" class="px-4 py-6 text-center fgr-muted">目前篩選條件下無符合資料</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(r => {
    const qm = QUADRANT_META[r.quadrant];
    const selCls = r.id === state.selectedUnitId ? "is-selected" : "";
    return `
      <tr class="cursor-pointer ${selCls}" data-id="${r.id}">
        <td class="px-3 py-2">
          <div class="font-bold fgr-title">${escapeHtml(r.project)}</div>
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
  renderProjectTags();
  renderFilterChips();
  renderAudit(comp);
  renderKPIs(comp);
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
  const link = document.createElement("a");
  link.download = `2026_FGR_區域房型競爭力矩陣_${new Date().toISOString().slice(0, 10)}.png`;
  link.href = state.chartInstance.toBase64Image("image/png", 1.0);
  link.click();
}

function exportPMXlsx() {
  if (!state.lastComputed || !state.lastComputed.allPlotted.length) {
    alert("目前沒有可匯出的有效診斷資料。");
    return;
  }
  const rows = state.lastComputed.allPlotted.map(r => ({
    "建案名稱": r.project,
    "戶型": r.unit,
    "實質房型": r.room,
    "純建物坪數": r.areaMid ? Number(r.areaMid.toFixed(2)) : r.areaRaw,
    "純單價(萬/坪)": r.unitPrice || "",
    "純房屋總價(萬)": r.pureTotalMid ? Math.round(r.pureTotalMid) : "",
    "房型分數(實得/及格)": `${r.actualScore.toFixed(1)} / ${r.passScore.toFixed(1)}`,
    "及格基準達成率(%)": Number(r.achieveRate.toFixed(1)),
    "去化速度(%/月)": Number(r.speed.toFixed(2)),
    "實質月銷速(戶/月)": Number(r.monthlyUnits.toFixed(2)),
    "矩陣象限": QUADRANT_META[r.quadrant].name,
    "PM 實務決策與對策": QUADRANT_META[r.quadrant].advice
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "跨案PM診斷總表");
  XLSX.writeFile(wb, `2026_FGR_跨案PM決策診斷總表_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function loadVerifiedDemoData() {
  state.rawRows = [];
  state.selectedRooms.clear();
  state.selectedProjects.clear();
  state.selectedUnitId = null;
  VERIFIED_XINYI_27.forEach(item => {
    const rec = buildRecord(item);
    state.rawRows.push(rec);
    state.selectedRooms.add(rec.roomGroup);
    state.selectedProjects.add(rec.project);
  });
  refreshAll();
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
// 11. 事件綁定與雙保險啟動（相容 CodePen 與 GitHub Pages）
// ---------------------------------------------------------
function initApp() {
  // Header toolbar
  document.getElementById("btnLoadDemo").addEventListener("click", loadVerifiedDemoData);
  document.getElementById("btnTplXlsx").addEventListener("click", () => downloadTemplate("xlsx"));
  document.getElementById("btnTplCsv").addEventListener("click", () => downloadTemplate("csv"));
  document.getElementById("btnPrintPdf").addEventListener("click", () => window.print());

  // Dropzone & file input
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

  // Clear all
  document.getElementById("btnClearAll").addEventListener("click", () => {
    if (!state.rawRows.length) return;
    state.rawRows = [];
    state.selectedRooms.clear();
    state.selectedProjects.clear();
    state.selectedUnitId = null;
    refreshAll();
  });

  // Audit drawer toggle
  document.getElementById("btnToggleAudit").addEventListener("click", (e) => {
    const drawer = document.getElementById("auditDrawer");
    const isHidden = drawer.classList.toggle("hidden");
    e.target.textContent = isHidden ? "展開資料稽核與編修明細 ▾" : "收合資料稽核與編修明細 ▴";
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
      speed: document.getElementById("mSpeed").value || 1.0,
      note: document.getElementById("mNote").value.trim()
    });
    state.rawRows.push(rec);
    state.selectedRooms.add(rec.roomGroup);
    state.selectedProjects.add(rec.project);
    manualModal.classList.add("hidden");
    refreshAll();
  });

  // Default load verified 27-unit dataset on startup
  loadVerifiedDemoData();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
