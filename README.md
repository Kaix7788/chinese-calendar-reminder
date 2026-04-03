# 農曆紀念日提醒 (Chinese Calendar Reminder)

Chrome Extension，記錄農曆紀念日（長輩生日、祭祀日），自動轉換為西曆後同步到 Google Calendar。

> 農曆日期每年對應不同的西曆日期，手動查詢容易忘記。這個擴充功能幫你一次設定，自動同步未來數年的日曆事件。

## 功能

- **紀念日管理** — 新增、編輯、刪除，支援生日與祭祀兩種類型
- **農曆轉換** — 即時預覽農曆對應的西曆日期，支援閏月
- **Google Calendar 同步** — 一鍵同步，自動建立獨立日曆，可選 1/3/5/10 年範圍
- **刪除連動** — 刪除紀念日時可選擇同時移除 Google Calendar 上的事件
- **匯出/匯入** — JSON 備份與還原，支援合併或覆蓋模式
- **Popup 快速檢視** — 顯示當月及下月的紀念日與倒數天數

## 截圖

| Options Page | Popup |
|:---:|:---:|
| 兩欄佈局：紀念日列表 + 表單/同步設定 | 近期紀念日 + 倒數標籤 |

## 安裝

從 Chrome Web Store 安裝（即將上架）。

## 使用方式

1. 點擊擴充功能圖示 → 底部「管理所有紀念日」進入設定頁
2. 填寫名稱、選擇類型、選擇農曆月日 → 儲存
3. 點擊「同步到 Google 日曆」→ 授權 Google 帳號
4. 完成！紀念日會出現在 Google Calendar 的「農曆紀念日」日曆中

## 技術棧

| 項目 | 說明 |
|------|------|
| 平台 | Chrome Extension (Manifest V3) |
| 前端 | Vanilla JS (ES Modules) + CSS |
| 農曆轉換 | [lunar-javascript](https://github.com/6tail/lunar-javascript) |
| 儲存 | chrome.storage.local |
| 授權 | chrome.identity API (OAuth 2.0) |
| 日曆 | Google Calendar REST API v3 |

## 專案結構

```
├── popup/          # Popup 頁面（精簡檢視）
├── options/        # Options Page（完整管理介面）
├── shared/         # 共用模組
│   ├── constants.js        # 類型列舉、農曆顯示名稱
│   ├── lunar-converter.js  # 農曆↔西曆轉換
│   ├── storage.js          # chrome.storage CRUD
│   └── calendar-api.js     # Google Calendar API
├── lib/            # lunar-javascript 瀏覽器 bundle
└── icons/          # 擴充功能圖示
```

## License

MIT
