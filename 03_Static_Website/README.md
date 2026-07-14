# Lecturer Course Hub – Static HTML/CSS/JS

## Chạy offline
1. Giải nén thư mục.
2. Mở `index.html` bằng Chrome/Edge/Firefox.
3. Website dùng `js/local-data.js`; không cần cài Node.js hoặc server.

## Kết nối Google Sheet
1. Dán `04_Google_Apps_Script/Code.gs` vào Apps Script của Google Sheet.
2. Deploy dạng Web App và copy URL kết thúc bằng `/exec`.
3. Mở `js/config.js`, dán URL vào `googleAppsScriptUrl`.
4. Mở lại website và bấm **Refresh nội dung**.

## Deploy Vercel
Có thể kéo cả thư mục `03_Static_Website` vào Vercel Drop, dùng Vercel CLI, hoặc đưa lên GitHub rồi import vào Vercel. Đây là website tĩnh; không cần npm và không có build step.

## File chính
- `index.html`: cấu trúc trang.
- `css/style.css`: giao diện responsive.
- `js/local-data.js`: dữ liệu demo offline.
- `js/config.js`: URL Apps Script.
- `js/app.js`: render, tìm kiếm, Refresh JSONP và localStorage cache.
- `demo-files/`: DOCX/PPTX mẫu dùng khi chạy offline hoặc deploy nguyên thư mục.


## Bản vá 1.1.1 – sửa ảnh bìa môn học bị chớp
- Môn học mới có thể để trống `cover_image_url`; website sẽ dùng `assets/course-placeholder.svg`.
- Link ảnh lỗi chỉ được xử lý một lần (`this.onerror = null`), tránh vòng lặp tải ảnh vô hạn.
- Hỗ trợ thêm link Google Drive dạng `/open?id=...` và `/uc?...&id=...`.
- `index.html` đã thêm version query để trình duyệt không giữ JavaScript cũ sau khi deploy.

## Giao diện v1.2.0

- Card môn học chỉ hiển thị thông tin tóm tắt để lưới luôn cân đối.
- Nút **Xem chi tiết** mở cửa sổ rộng riêng.
- Nội dung chi tiết có 4 tab: Tổng quan, Buổi học, Kiểm tra, Tài liệu.
- Buổi học hiển thị theo hàng ngang trên desktop và tự xếp một cột trên mobile.


## Lecturer Profile & Publications v1.3.0

- Khối Lecturer Profile được rút gọn để dễ nhìn.
- Nút **Xem hồ sơ** mở cửa sổ rộng riêng.
- Hồ sơ có 3 tab: Tổng quan, Liên hệ và Publications.
- Sheet `Publications` điều khiển danh sách paper đã public.
- `is_published = TRUE` để hiển thị paper; `is_demo = TRUE` để gắn nhãn **DỮ LIỆU MẪU**.
- Hỗ trợ link PDF, DOI, Publisher và Google Scholar.
- File demo: `demo-files/Profile/Publications/Sample_Publication_Paper.pdf`.

## Ba kiểu giao diện v1.4.0

- **Xanh chuyên nghiệp:** giao diện sáng, course dạng lưới 3 cột.
- **Tối hiện đại:** nền navy/tím, course dạng lưới 2 cột.
- **Học thuật tối giản:** nền kem/xanh lá, course dạng danh sách ngang.
- Người xem chọn bằng nút **Giao diện** trên header; lựa chọn được lưu trong `localStorage` và giữ nguyên khi mở lại trang.
- Không cần thay đổi Google Sheet, Apps Script hoặc `js/config.js`.
