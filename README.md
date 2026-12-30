# ĐổiFile

Website chuyển đổi file bằng tiếng Việt. Trình duyệt xử lý file trực tiếp trên thiết bị. Kết quả được giữ trong bộ nhớ cho đến khi bạn đóng hoặc tải lại trang.

## Chạy trên máy

Từ thư mục chứa `index.html`, chạy lệnh sau với Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Mở [http://127.0.0.1:8000](http://127.0.0.1:8000). Website sử dụng mô-đun JavaScript nên cần mở qua HTTP hoặc HTTPS. Các thư viện và phông chữ đã có sẵn trong kho.

## Tính năng

- Chuyển đổi ảnh giữa các định dạng phổ biến và xuất ảnh thành PDF.
- Xuất các trang PDF thành ảnh, trích văn bản từ PDF hoặc DOCX.
- Chuyển đổi âm thanh sang MP3 hoặc WAV và trích âm thanh từ video nếu trình duyệt hỗ trợ.
- Chuyển đổi CSV, TSV và JSON.
- Xử lý nhiều file và tải kết quả trong một gói ZIP.

Mỗi lần có thể thêm tối đa 30 file, mỗi file tối đa 100 MB. Bảng dữ liệu giới hạn 16 MB. Âm thanh giới hạn 30 phút. PDF dạng ảnh cần nhận dạng ký tự riêng để lấy văn bản.

## Cấu trúc

- `index.html` và `styles.css` tạo giao diện.
- `app.js` quản lý hàng đợi, lịch sử và tải kết quả.
- `convert.js` xử lý chuyển đổi định dạng.
- `vendor/licenses/` chứa giấy phép của các thư viện và phông chữ đi kèm.
