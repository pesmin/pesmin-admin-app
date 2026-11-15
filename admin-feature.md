# Pesmin Admin Console – Review & Đề xuất tính năng

> Đối tượng: nhân viên Pesmin vận hành nền tảng. Ngày review: 2026-11-15.
> **Nguyên tắc bất biến:** admin chỉ thấy *metadata vận hành* (tài khoản, gói, hạn mức, doanh thu, sức khoẻ hệ thống). **Không bao giờ** đọc được nội dung khách hàng: project, issue, chat, note, file, tên task, tên project, nội dung họp/PEMI.

---

## 0. Trạng thái Sprint 1 (2026-11-15)

| Hạng mục | Trạng thái |
|---|---|
| Bỏ Marketing Hub (UI, API, Parcelvoy/Listmonk client, config, script) | Xong |
| Bỏ danh sách member + tên/key project; ticket không còn screenshot, `system_info` chỉ whitelist | Xong |
| Audit cả thao tác xem (`user.view`, `workspace.view`, `feedback.view`) | Xong |
| Bắt buộc nhập lý do (5–500 ký tự): unsuspend, đổi gói, cấp credit, mark-paid/huỷ order, đổi role/khoá admin, reset mật khẩu/MFA | Xong |
| Session cookie HttpOnly + SameSite=Strict + header chống CSRF (bỏ localStorage) | Xong |
| MFA TOTP bắt buộc (cần `PEMI_SECRETS_KEY`; thiếu key thì không ép) | Xong |
| Khoá tài khoản 15 phút sau 5 lần sai | Xong |
| UI làm lại: bỏ mô tả thừa, CSS dùng chung, ReasonDialog/pagedList dùng lại | Xong |
| Không có "hỗ trợ tạm thời" (C2 bị loại bỏ theo quyết định) | Quyết định |
| DB role chỉ-đọc trên view metadata | Chưa làm (cần hạ tầng DB) |
| IP allowlist | Chưa làm (cấu hình gateway) |

---

### Sprint 2 (2026-11-15) — hỗ trợ qua ticket + doanh thu

| Hạng mục | Trạng thái |
|---|---|
| Trao đổi với khách **trong ticket** (không chat trực tiếp): staff trả lời, khách thấy trong Support của app + email; khách trả lời lại trong ticket, ticket đã đóng sẽ tự mở lại | Xong |
| Khách chỉ thấy "Pesmin Support", không lộ tên nhân viên; chỉ người tạo ticket đọc/ghi được thread | Xong |
| Ưu tiên (low/normal/high/urgent), SLA phản hồi đầu tiên (4h/8h/24h/72h), hàng đợi "Needs reply" / "SLA breached", median first reply 30 ngày | Xong |
| Mẫu trả lời (canned responses) | Xong |
| Trang Revenue: MRR/ARR theo từng loại tiền (USD, VND không quy đổi), doanh thu tháng này/trước, đơn chờ, khách trả phí mới, gói hết hạn, danh sách hết hạn 30 ngày | Xong |
| Churn đúng nghĩa, trial→paid, cổng thanh toán, hoá đơn | Chưa (Sprint 3-4) |

---

### Sprint 3 (2026-11-15) — theo dõi người dùng

| Hạng mục | Trạng thái |
|---|---|
| Funnel kích hoạt 7 bước (đăng ký → xác minh email → tạo workspace → mời đồng đội → tạo project → tạo item → quay lại sau ngày 1), chỉ là số đếm | Xong |
| Retention theo cohort tuần (8 cohort, tuần 1–4), tính theo lần đăng nhập | Xong |
| Cảnh báo: workspace chạm ≥80% hạn mức thành viên/dung lượng; workspace trả phí không đăng nhập 14 ngày; đột biến đăng ký (≥10 và ≥3× trung bình 14 ngày) | Xong |
| Sức khoẻ hệ thống (uptime, lỗi 5xx, chi phí AI) | Chưa — nên dùng Grafana/Sentry, cần hạ tầng |

---

## 1. Hiện trạng ban đầu (trước Sprint 1)

Angular 22, standalone + signals, 10 màn hình, backend `/api/v1/admin/*` (Go), RBAC 4 vai trò: `owner / support / billing / readonly`.

| Màn hình | Làm gì | Đánh giá |
|---|---|---|
| Login + idle timeout + đổi mật khẩu + quản lý session | bcrypt chống timing, session 12h, token hash | Tốt, thiếu MFA |
| Overview | tổng user/workspace/project/issue, DAU/WAU/MAU, sign-up theo ngày, hàng đợi ticket/suspended | Dùng được, thiếu doanh thu & xu hướng |
| Users | tìm, lọc, suspend/unsuspend, xem membership | Cần, nhưng cần cắt bớt dữ liệu |
| Workspaces (+ detail) | list, plan, quota, members, projects | **Vi phạm nguyên tắc riêng tư** (xem §2) |
| Subscriptions | đổi plan/max member/storage/hạn | Cần |
| Orders | xác nhận thanh toán thủ công, huỷ | Cần (đang làm tay) |
| Support tickets | list, gán, note nội bộ, đổi trạng thái | Cần, nhưng ticket đang kéo kèm screenshot/system_info |
| Announcements | CRUD thông báo hệ thống | Cần – **nhưng không có menu/route** (API có, UI thiếu) |
| Marketing Hub | iframe Parcelvoy Studio (localhost:3000) | Xem §3 |
| Audit logs | lọc + export CSV | Cần, nhưng chỉ ghi thao tác *ghi* |
| Staff & RBAC | CRUD admin, reset mật khẩu | Cần |

---

## 2. Vấn đề cần sửa (ưu tiên cao → thấp)

### 🔴 P0 – Vi phạm nguyên tắc "không truy cập dữ liệu khách"
1. **`/workspaces/{id}/projects-summary`** trả `key` + `name` của từng project (kể cả đã xoá). Tên project là dữ liệu khách (có thể lộ tên khách hàng/dự án mật). → Chỉ trả **số lượng** (active/trashed), bỏ tên + key. Xoá tab "Projects Summary" hoặc đổi thành bộ đếm.
2. **`/workspaces/{id}/members`** trả email, tên, chức danh của mọi thành viên. → Admin chỉ cần *owner* (liên hệ) + số seat. Bỏ danh sách thành viên đầy đủ, hoặc chỉ cho `owner` role và có ghi audit + lý do.
3. **Ticket detail** kéo `screenshot_url` + `system_info` (JSON tuỳ ý). Screenshot rất dễ chứa dữ liệu khách. → Cho phép nhưng: người dùng phải *chủ động đính kèm và đồng ý* (checkbox "chia sẻ ảnh với Pesmin"), `system_info` chỉ whitelist (browser, OS, app version, route, error code) — không URL đầy đủ/ID nội dung.
4. **Overview đếm `backlog_items` toàn nền tảng** – chỉ là số, chấp nhận được; giữ ở dạng tổng hợp, không cho drill-down.
5. **Audit chỉ ghi thao tác ghi (13 điểm), không ghi đọc** (GetUser, ListMembers, GetFeedback…). → Ghi audit cả thao tác *xem* dữ liệu cá nhân (user detail, ticket detail). Đây là bằng chứng chứng minh "không truy cập dữ liệu khách".

### 🟠 P1 – Bảo mật tài khoản admin
6. Token admin lưu **localStorage** (`X-Admin-Token`) → dễ bị XSS đánh cắp. Chuyển sang cookie `HttpOnly; Secure; SameSite=Strict` (code đã có chú thích "cookie" nhưng thực tế dùng header).
7. **Chưa có MFA** cho admin (user app đã có MFA). Bắt buộc TOTP cho cả 4 vai trò.
8. Mật khẩu admin do owner tạo/reset và gửi tay → chuyển sang invite link + bắt đổi mật khẩu lần đầu.
9. Chưa có **IP allowlist / VPN-only** cho `/admin`. Nên chặn ở gateway.
10. Rate limit login có (`authRateLimiter`) nhưng chưa có **khoá tài khoản sau N lần sai** và cảnh báo.
11. Hành động nhạy cảm (suspend, đổi plan, mark-paid, grant credits, tạo/đổi quyền admin) cần **bắt buộc nhập lý do** + (tuỳ chọn) duyệt 2 người cho grant credits/giảm giá lớn.

### 🟡 P2 – Thừa / chưa đạt / kỹ thuật
12. **Marketing Hub (Parcelvoy iframe)**: nặng (cả một hệ React riêng, `start-all.mjs`, `docker-compose.parcelvoy.yml` nằm trong admin app), đang ở `localhost:3000`, phần lớn model `Parcelvoy*`/`Marketing*` trong `admin.models.ts` + ~15 hàm trong `AdminApiService` **không được component nào dùng** (component chỉ iframe). Đây là phần *thừa* nhiều nhất. Khuyến nghị: giai đoạn đầu **bỏ**, dùng email transactional + announcement; khi cần mới tách thành dịch vụ riêng.
13. `AdminApiService` ~420 dòng, 1 file cho mọi thứ → tách theo domain (users/billing/support/…).
14. Duplicate icon `file-text` cho cả Orders và Audit; nhãn nav tiếng Anh, README còn là mặc định Angular CLI.
15. Plan type `'pro'` lẫn với `'team'|'business'` trong `AdminPlanId` – kiểm tra thống nhất với bảng giá thật.
16. Cấu trúc `environment.ts` có `authUrl`, `backendUrl` có thể không dùng; `.angular/cache`, `dist` đang nằm trong thư mục (đảm bảo ignore).
17. Test: có spec cho phần lớn component nhưng thiếu cho billing-orders, dashboard logic mới, auth interceptor/guard, e2e luồng "mark paid → plan đổi".
18. Billing: chỉ có "mark paid" thủ công, không có cổng thanh toán/webhook, không hoá đơn, không hoàn tiền.

---

## 3. Tính năng cần có để vận hành Pesmin

Chia theo mức cần thiết. Mọi mục đều **chỉ dùng dữ liệu tổng hợp/metadata**.

### A. Must-have (MVP vận hành)

**A1. Tài khoản & tenant (giữ, siết lại)**
- Tìm user theo email; trạng thái (active/suspended/chưa verify), ngày tạo, lần hoạt động cuối, số workspace, vai trò.
- Workspace: tên, slug, owner, plan, số seat đã dùng/tối đa, storage dùng/hạn mức, ngày tạo, hoạt động cuối. **Không** tên project, **không** list member.
- Hành động: suspend/unsuspend (có lý do), gửi lại email xác minh, force logout session, reset MFA (khi user mất thiết bị, có xác minh danh tính).
- "Impersonate" **KHÔNG làm**. Không có ngoại lệ, kể cả khi khách đồng ý.

**A2. Support khách hàng**
- Hàng đợi ticket: trạng thái, ưu tiên, SLA (hạn phản hồi), người phụ trách, nhãn, workspace/plan (để ưu tiên khách trả phí).
- Trả lời khách ngay trong console (email/in-app), không chỉ note nội bộ. Mẫu trả lời nhanh (canned responses).
- Gộp ticket trùng; liên kết ticket ↔ lỗi/lô sửa; đóng tự động khi quá hạn.
- Đính kèm chẩn đoán **do khách đồng ý**, whitelist trường (xem P0-3).
- Chỉ số: thời gian phản hồi đầu tiên, thời gian giải quyết, ticket tồn theo tuần, CSAT.

**A3. Doanh thu & thanh toán**
- Dashboard: **MRR, ARR, doanh thu tháng, ARPU, số khách trả phí theo plan**, doanh thu mới/mở rộng/giảm/mất (MRR movement).
- **Churn** (logo churn, revenue churn), **trial → paid conversion**, số workspace sắp hết hạn (7/14/30 ngày) – danh sách để chăm sóc/gia hạn.
- Orders: trạng thái, đối soát (mã tham chiếu chuyển khoản/VNĐ), hoá đơn PDF, hoàn tiền/credit note, ghi chú đối soát.
- Cổng thanh toán (Stripe/PayOS/VNPay) + webhook tự động xác nhận, giảm "mark paid" tay.
- Credits: lịch sử cấp/tiêu thụ (số liệu tổng, không nội dung), cấp thủ công có lý do + duyệt.
- Mã giảm giá/khuyến mãi, gia hạn/trial extension có lý do.

**A4. Theo dõi người dùng & biến động**
- Funnel: đăng ký → xác minh email → tạo workspace → mời thành viên → tạo project đầu tiên → hoạt động tuần 1/4 (activation). *Chỉ là cờ boolean/đếm, không nội dung.*
- Retention theo cohort (D1/D7/D30), DAU/WAU/MAU, stickiness (DAU/MAU).
- Tăng trưởng: sign-up/ngày, workspace mới, tỉ lệ chấp nhận lời mời.
- Cảnh báo: tăng đột biến đăng ký (spam/bot), workspace không hoạt động N ngày (nguy cơ churn), workspace chạm 80–100% quota (cơ hội upsell).
- Phân khúc theo quốc gia/locale/múi giờ, plan, quy mô workspace.

**A5. Sức khoẻ hệ thống**
- Trạng thái API, DB, Redis/queue, resource-service, pemi-agent, email gửi; tỉ lệ lỗi 5xx, p95 latency, hàng đợi job.
- Chi phí AI/PEMI theo workspace (token/phút – chỉ số lượng, không nội dung) để kiểm soát biên lợi nhuận.
- Storage tổng, workspace dùng nhiều nhất, tăng trưởng/ngày.
- Liên kết sang Grafana/Sentry thay vì tự dựng lại.

**A6. Bảo mật & tuân thủ nội bộ**
- MFA bắt buộc, cookie HttpOnly, IP allowlist, khoá tài khoản (P1 ở trên).
- Audit log bất biến (append-only), ghi cả thao tác *xem*, export CSV, lọc theo admin/hành động/đối tượng.
- Quản lý admin: vai trò (`owner/support/billing/readonly`), nhật ký đăng nhập, thu hồi session, **review quyền định kỳ**.
- Yêu cầu quyền riêng tư của khách: xuất dữ liệu/xoá tài khoản (GDPR/PDPL) – admin chỉ *kích hoạt quy trình tự động*, không xem dữ liệu.

### B. Should-have (sau MVP)

- **Thông báo & truyền thông**: announcement (đã có, cần menu), banner bảo trì, lên lịch, nhắm theo plan/vùng; email giao dịch (hoá đơn, hết hạn, chào mừng) theo template.
- **Feature flags & rollout**: bật/tắt tính năng theo plan/workspace, gói beta, kill-switch.
- **Quản lý gói (Plan catalog)**: chỉnh giá/hạn mức/tính năng của plan trong console thay vì hardcode.
- **Dunning**: nhắc thanh toán, tự hạ gói khi quá hạn, thời gian ân hạn.
- **Lead/Sales pipeline nhẹ**: lead từ landing page → liên hệ → chuyển đổi (backend đã có `GetMarketingLeadCounts`), gắn với enterprise/SSO yêu cầu báo giá.
- **Báo cáo định kỳ tự gửi** (tuần/tháng) cho ban lãnh đạo: MRR, churn, ticket, uptime.
- **Quản lý phiên bản app & release note**, thông báo force-update.

### C. Nice-to-have

- **C1. Health score workspace** (tổng hợp từ activation, seat utilization, ticket, thanh toán) → ưu tiên chăm sóc khách.
- **C3. NPS/CSAT survey** trong app, thống kê tổng.
- **C4. Trung tâm trợ giúp/FAQ** liên kết ticket (gợi ý bài viết trước khi gửi ticket để giảm tải).
- **C5. Đa ngôn ngữ cho console** (VI/EN).

---

## 4. Không làm (ranh giới riêng tư)

| Không | Lý do |
|---|---|
| Xem/ tìm kiếm project, issue, sprint, task, chat, note, file, cuộc họp, bản ghi PEMI | Dữ liệu khách |
| Hiển thị tên project/key, danh sách thành viên chi tiết | Có thể là thông tin mật của khách |
| Impersonate/đăng nhập thay khách, hoặc bất kỳ quyền hỗ trợ tạm thời vào dữ liệu khách | Quyết định: tuyệt đối không |
| Truy cập trực tiếp DB production từ console | Mọi số liệu qua bảng tổng hợp/view riêng đã lọc |
| Marketing nhắm theo *nội dung* khách | Chỉ theo metadata (plan, vùng, trạng thái) |

**Gợi ý kỹ thuật bảo vệ cứng:** tạo DB role riêng `pesmin_admin_ro` chỉ có quyền `SELECT` trên các **view** metadata (users, workspaces, subscriptions, orders, feedback, aggregates) – không cấp quyền trên bảng nội dung (`projects`, `backlog_items`, `messages`, `notes`, …). Như vậy dù code có lỗi, admin vẫn không đọc được dữ liệu khách.

---

## 5. Lộ trình đề xuất

| Giai đoạn | Nội dung |
|---|---|
| **S1 – Siết riêng tư & bảo mật (nên làm trước)** | P0-1..5 (bỏ tên project/member, whitelist ticket, audit đọc), MFA, cookie HttpOnly, lý do bắt buộc, DB view read-only |
| **S2 – Doanh thu & support** | MRR/churn/expiry dashboard, SLA ticket, trả lời khách trong console, announcement menu, hoá đơn |
| **S3 – Theo dõi user** | Funnel/retention/cohort, cảnh báo quota & churn, health system |
| **S4 – Tự động hoá** | Cổng thanh toán + webhook, dunning, feature flags, plan catalog |
| **Dọn dẹp** | Bỏ/tách Marketing Hub, tách `AdminApiService`, dọn model thừa, cập nhật README, bổ sung test |
