/**
 * CẤU HÌNH WEBSITE
 * 1) Để trống googleAppsScriptUrl: website dùng dữ liệu demo cục bộ và chạy hoàn toàn offline.
 * 2) Dán URL Web App /exec của Google Apps Script: nút Refresh sẽ đọc Google Sheet qua JSONP.
 */
window.APP_CONFIG = {
  googleAppsScriptUrl: "https://script.google.com/macros/s/AKfycbz_sDskYx88miztcqISmrTahJs_583uaCQ7YJIMYxnhcq6cnhzM5ej6YSzyohTGOOc/exec",
  refreshTimeoutMs: 15000,
  useCachedLiveData: true
};
