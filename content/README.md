# Cập nhật nội dung SEMI

Nội dung tiêu chuẩn SEMI được tách khỏi code, nằm trong file **JSON** trong thư mục `content/standards/`. Bạn chỉ cần sửa file này, không cần sửa JavaScript hay HTML.

Hiện có: `content/standards/e87.json` (SEMI E87 — Carrier Management).

## Cấu trúc file `e87.json`

| Khóa | Dùng để làm gì | Ghi chú |
|---|---|---|
| `code`, `revision` | Mã và phiên bản hiển thị ở đầu trang | Đổi khi SEMI ra bản mới (ví dụ `E87-0225`) |
| `verifyNote` | Dòng cảnh báo "kiểm tra semi.org" | Giữ lại |
| `overview`, `analogy` | Đoạn giới thiệu và ví dụ dễ hiểu | |
| `lessons` | Các bài học (có thể thêm, bớt, đổi thứ tự) | `body` là HTML đơn giản: `<p>`, `<ul>`, `<li>`, `<b>`, `<i>` |
| `states` | Định nghĩa các trạng thái: `carrierId`, `slotMap`, `accessing`, `association`, `reservation` | Mỗi trạng thái có `id`, `name`, `desc` |
| `portStates` | Sơ đồ trạng thái port: `nodes` (vị trí, tên) và `edges` (chuyển trạng thái) | `x`, `y` là vị trí trên sơ đồ |
| `lifecycle` | Các bước trong vòng đời một hộp (dùng cho dòng thời gian) | `state.port`, `carrierId`, `slotMap`, `accessing` phải khớp `id` trong `portStates` / `states` (hoặc `null`) |
| `accessModes` | Chế độ MANUAL / AUTO và những gì được/không được phép | |
| `slotMapValues` | Các giá trị slot map và màu hiển thị | `code` là số, không đổi |
| `services` | Danh sách service: `name`, `type` (R/N), `group` (`carrier`, `port`, `access`), `purpose` | |
| `quiz` | Câu hỏi trắc nghiệm | `answer` là chỉ số đáp án đúng, bắt đầu từ 0 |
| `flashcards` | Thẻ ghi nhớ thuật ngữ | |
| `related` | Các tiêu chuẩn liên quan | |

## Quy tắc quan trọng

1. **Mọi văn bản phải có cả `en` và `vi`**, ví dụ:
   ```json
   "name": { "en": "Carrier Management (CMS)", "vi": "Quản lý hộp chứa (CMS)" }
   ```
2. **Giữ JSON hợp lệ**: dấu phẩy, ngoặc, dấu nháy kép `"` đều phải đúng. Sau khi sửa, kiểm tra bằng:
   ```bash
   node -e "JSON.parse(require('fs').readFileSync('content/standards/e87.json','utf8')); console.log('OK')"
   ```
3. **Không đổi `id` của trạng thái** nếu không cần thiết, vì `lifecycle` và `portStates` tham chiếu đến chúng.
4. **Mở trang qua máy chủ cục bộ**, không mở trực tiếp file HTML (trình duyệt chặn đọc JSON khi mở `file://`):
   ```bash
   cd semiconductor-learning-lab && python3 -m http.server 8000
   ```
   Rồi mở `http://localhost:8000`.

## Các mục khác

Ngoài SEMI E87, các mục học khác cũng được đưa ra JSON:

| File | Nội dung |
|---|---|
| `content/fundamentals.json` | Bài học (`lessons`), thông tin các phần của wafer (`waferParts`: notch, edge, die, scribe), quiz (`quiz`), flashcard (`flashcards`) và mô phỏng quy trình (`processSteps`) |
| `content/equipment.json` | Bài học Thiết bị (`lessons`) và thông tin các bộ phận trong sơ đồ thiết bị (`parts`: foup, loadport, efem, robot, loadlock, chamber) |

Khóa `id` của `parts` phải khớp với `data-key` trong sơ đồ (`js/app.js`). Chỉ đổi tên hoặc nội dung, không đổi khóa, trừ khi bạn sửa cả sơ đồ.

Quiz và flashcard của mục Cơ bản bán dẫn nằm trong `content/fundamentals.json` (khóa `quiz` và `flashcards`). Mô phỏng quy trình nằm trong `content/fundamentals.json` (khóa `processSteps`): mỗi bước có `name`, `desc` và `state` (lớp oxide, photoresist, khắc, kim loại, phẳng hóa). Quiz E87 nằm trong `content/standards/e87.json`.

## Tiêu chuẩn hiện có và cách thêm tiêu chuẩn mới

Danh sách tiêu chuẩn nằm trong `content/standards/index.json`. Hiện có:

- `e87.json`: SEMI E87 — Quản lý hộp chứa (CMS)
- `e84.json`: SEMI E84 — Bàn giao I/O song song (PI/O). Các tab: Tổng quan, Tín hiệu, Trình tự bàn giao, Thời gian, Chân đầu nối, Quiz.

Để thêm một tiêu chuẩn (ví dụ E47.1):

1. Tạo `content/standards/e47-1.json` theo mẫu `e84.json`. Trường `id` phải trùng tên file (không kèm `.json`).
2. Thêm một mục vào `standards` trong `index.json`:
   ```json
   { "id": "e47-1", "file": "e47-1.json", "label": { "en": "SEMI E47.1 · FOUP", "vi": "SEMI E47.1 · FOUP" } }
   ```
3. Trong file mới, khai báo `"tabs"` là danh sách các tab muốn hiện. Chỉ dùng các tab có sẵn: `overview`, `signals`, `sequence`, `timing`, `pins`, `quiz` (cho E84 kiểu này) hoặc `lifecycle`, `ports`, `access`, `slots`, `services`, `quiz` (cho E87 kiểu này).

Lưu ý: tab `sequence` và `timing` và `pins` nhận dữ liệu theo đúng cấu trúc của `e84.json`. Nếu dùng lại chúng, giữ cùng tên trường.

## Lưu ý về bản quyền

Nội dung trong JSON là **bản tóm tắt tự viết để học**, không sao chép nguyên văn tài liệu SEMI. Không đưa toàn văn tiêu chuẩn SEMI vào trang công khai. Luôn đối chiếu với phiên bản hiện hành trên [semi.org](https://www.semi.org).
