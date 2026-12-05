# Hệ thống Quản lý Kho & Bán hàng Thiết bị Công nghệ Khánh Linh

Xây dựng ứng dụng web quản trị doanh nghiệp (Enterprise Admin Dashboard / ERP) cho Công ty Khánh Linh nhằm quản lý toàn diện kho thiết bị công nghệ (camera giám sát, thiết bị mạng, điện thông minh, đèn LED, phụ kiện), kết hợp quy trình bán hàng, hóa đơn, khách hàng và xuất báo cáo Excel thực tế.

### User Review & Critical Decisions

> [!IMPORTANT]
> Các quyết định chính đã được xác nhận trong bước làm rõ yêu cầu và sẽ làm nền tảng triển khai toàn bộ hệ thống:

- **Hình thức triển khai**: Xây dựng trực tiếp ứng dụng web tương tác hoàn chỉnh chạy ngay trên nền tảng React + TypeScript + Tailwind CSS (thay thế mô hình template tĩnh) để mọi nghiệp vụ hoạt động tức thời không cần cấu hình backend rời.
- **Phạm vi nghiệp vụ mở rộng**: Kết hợp đầy đủ cả hai khối **Quản lý Kho chuyên sâu** (Sản phẩm, SKU, Mã vạch, Danh mục, Nhà cung cấp, Kho, Nhập/Xuất, Kiểm kê, Lịch sử, Cảnh báo tồn) và **Quản lý Bán hàng & Đối tác** (Đơn hàng, Hóa đơn, Doanh thu, Khách hàng & Lịch sử mua hàng).
- **Lưu trữ & Xuất dữ liệu**: Khởi tạo bộ dữ liệu mẫu ngành thiết bị công nghệ sát thực tế, lưu trữ bền vững qua `localStorage` của trình duyệt (có nút khôi phục dữ liệu mẫu) và xuất file Excel `.xlsx` thực tế.
- **Luồng đăng nhập ban đầu**: Hiển thị màn hình Đăng nhập hệ thống đầu tiên với kiểm tra hợp lệ, ẩn/hiện mật khẩu, ghi nhớ đăng nhập và tài khoản mẫu phân quyền để kiểm thử nhanh.

### 1. Overview & Core Concept

- **Chức năng cốt lõi**: Hệ thống điều hành tập trung mọi luồng hàng hóa từ lúc nhập từ nhà cung cấp vào từng kho, kiểm kê điều chỉnh chênh lệch, cảnh báo sắp hết hàng, cho đến tạo đơn hàng bán ra, xuất hóa đơn cho khách hàng và tổng hợp báo cáo doanh thu – tồn kho theo thời gian thực.
- **Đối tượng sử dụng**: Ban giám đốc / Quản trị viên (theo dõi doanh thu, báo cáo, phân quyền nhân viên), Thủ kho (nhập/xuất/kiểm kê, quản lý SKU & mã vạch), và Nhân viên kinh doanh (lập đơn hàng, in hóa đơn, tra cứu lịch sử mua của khách hàng).
- **Giá trị mang lại**: Đồng bộ tồn kho tự động theo từng phiếu nhập, phiếu xuất, phiếu kiểm kê và đơn hàng hoàn thành; loại bỏ sai sót thủ công khi đối chiếu mã SKU/mã vạch và cung cấp số liệu xuất Excel ngay lập tức.

### 2. User Experience & Visual Design

- **Luồng trải nghiệm chính**:
  1. **Màn hình Đăng nhập**: Giao diện tập trung với logo Khánh Linh, tên hệ thống, biểu mẫu đăng nhập có ẩn/hiện mật khẩu, ghi nhớ tài khoản, thông báo lỗi rõ ràng khi sai thông tin và gợi ý tài khoản demo theo vai trò.
  2. **Không gian làm việc Enterprise (Sidebar + Header + Main Canvas)**:
     - *Sidebar cố định bên trái (`256px`, thu gọn `72px`)*: Nền xanh navy `#1E3A5F`, hiển thị logo Công ty Khánh Linh, tên hệ thống **QUẢN LÝ KHO THIẾT BỊ**, chia 5 nhóm nghiệp vụ rõ ràng (Tổng quan, Bán hàng & Đối tác, Quản lý kho, Nghiệp vụ kho, Báo cáo - Thống kê, Hệ thống).
     - *Header trên cùng*: Nền trắng `#FFFFFF`, viền dưới `#E2E8F0`, hiển thị tiêu đề trang & breadcrumb ngữ cảnh, chuông thông báo cảnh báo tồn kho hoạt động thực (liệt kê các sản phẩm sắp hết/hết hàng để chuyển nhanh tới trang xử lý), ảnh đại diện, tên & vai trò nhân viên đăng nhập cùng menu thông tin cá nhân / đăng xuất.
     - *Khu vực nội dung chính (`#F8FAFC`)*: Bố cục desktop chuẩn `1440px`, tự động co giãn linh hoạt cho laptop, máy tính bảng và điện thoại (sidebar chuyển thành ngăn kéo di động).
- **Nhận diện thị giác & Bảng màu**:
  - *Phong cách*: Modern Enterprise Dashboard tối giản, sắc nét, ưu tiên khả năng đọc lướt nhanh bảng dữ liệu mật độ cao.
  - *Hệ thống màu 60-30-10*:
    - Nền tổng thể: `#F8FAFC` | Nền bảng & thẻ: `#FFFFFF` | Viền hairline: `#E2E8F0`
    - Thanh điều hướng: `#1E3A5F` (Navy) | Nhấn chính (CTA, mục đang chọn): `#2563EB` | Nền phụ nhấn: `#EFF6FF`
    - Chữ chính: `#1F2937` | Chữ phụ: `#64748B`
    - Ngữ nghĩa trạng thái (luôn đi kèm nhãn chữ hoặc biểu tượng, không dùng màu đơn độc): Thành công / Xuất Excel `#16A34A`, Cảnh báo sắp hết / Sửa `#F59E0B`, Hết hàng / Xóa / Lỗi `#DC2626`.
- **Kiểu chữ & Phân cấp số liệu**:
  - Sử dụng cặp font hiện đại hỗ trợ tiếng Việt đầy đủ: **Plus Jakarta Sans** cho tiêu đề và nội dung giao diện, kết hợp **JetBrains Mono** kèm `font-variant-numeric: tabular-nums` cho toàn bộ mã SKU, mã vạch, mã phiếu, đơn giá và cột số lượng trong bảng để căn thẳng hàng tuyệt đối.
  - Quy chuẩn kích thước: Tiêu đề trang `22–24px`, Tiêu đề khu vực `17–18px`, Nội dung `14–15px`, Bảng dữ liệu `13–14px`, Chú thích `12–13px`.
- **Quy chuẩn thành phần & Phản hồi tương tác**:
  - Bảng dữ liệu chuẩn hóa có thanh tìm kiếm trực tiếp, bộ lọc đa điều kiện, phân trang, hiển thị tổng số bản ghi, trạng thái trống có nút hành động khởi tạo và trạng thái tải mượt mà.
  - Nút chức năng đồng nhất màu sắc và icon (`Thêm mới` xanh dương, `Sửa` cam, `Xóa` đỏ, `Xem` xanh nhạt, `Lưu` xanh dương, `Hủy` xám, `Xuất Excel` xanh lá), nhãn trên một dòng duy nhất.
  - Thao tác thêm/sửa/xóa/xuất kho có kiểm tra dữ liệu bắt buộc (`*`), báo lỗi ngay dưới ô nhập, hộp thoại xác nhận trước khi xóa và thông báo toast tức thì (`Thêm sản phẩm thành công`, `Số lượng tồn kho không đủ để xuất hàng`, v.v.).

### 3. Key Product Decisions & Trade-Offs

- **Quyết định 1 — Kiến trúc lưu trữ đồng bộ trên trình duyệt (`localStorage` Store)**:
  - *Giải pháp chọn*: Xây dựng tầng quản lý trạng thái tập trung với bộ dữ liệu khởi tạo phong phú (thiết bị camera Hikvision/Ezviz, router/switch TP-Link/MikroTik, công tắc thông minh Tuya, đèn LED Rạng Đông/Philips) lưu tự động vào `localStorage`.
  - *Lý do*: Đảm bảo mọi thao tác tạo phiếu nhập, xuất kho, kiểm kê hay chốt đơn hàng cập nhật tồn kho và biểu đồ tức thời ngay trong trình duyệt mà không gặp lỗi cấu hình máy chủ rời.
  - *Phương án khác đã cân nhắc*: Backend Python/SQL Server tách biệt — không phù hợp để chạy trực tiếp ngay trong phiên bản web preview hiện tại.
- **Quyết định 2 — Xuất Excel `.xlsx` thực tế & Sinh mã vạch SVG chuẩn**:
  - *Giải pháp chọn*: Tích hợp thư viện SheetJS (`xlsx`) để xuất báo cáo, tồn kho, danh sách đơn hàng thành file `.xlsx` mở trực tiếp bằng Microsoft Excel; đồng thời vẽ mã vạch Code-128 dạng vector sắc nét cho từng sản phẩm SKU.
  - *Lý do*: Đáp ứng đúng nhu cầu xuất báo cáo kế toán/kho thực tế và quét/in tem mã vạch thiết bị công nghệ thay vì xuất CSV thô dễ lỗi font tiếng Việt.
- **Quyết định 3 — Phân tách rõ luồng Nghiệp vụ Kho và Bán hàng nhưng liên thông tồn kho**:
  - *Giải pháp chọn*: Khi lập **Đơn hàng / Hóa đơn** và chuyển trạng thái `Hoàn thành`, hệ thống tự động trừ tồn kho tại kho tương ứng và ghi nhận vào **Lịch sử xuất kho**; ngược lại, khi lập **Phiếu nhập kho**, tồn kho tăng lên và cập nhật trạng thái cảnh báo ngay lập tức.
  - *Lý do*: Đảm bảo tính nhất quán nghiệp vụ ERP, tránh lệch số liệu giữa sổ bán hàng và sổ kho.

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Sơ đồ kiến trúc hệ thống**:

```
┌────────────────────────────────────────────────────────────────────────┐
│                       KHÁNH LINH ERP WORKSPACE                         │
├──────────────────┬─────────────────────────────────────────────────────┤
│  Auth Gate       │  Kho Lưu Trữ Trung Tâm (Context + localStorage)     │
│  (Màn hình Login │  ├── Sản phẩm (SKU, Barcode, Giá, Tồn tối thiểu)    │
│   & Phân quyền)  │  ├── Danh mục, Nhà cung cấp, Kho bãi                │
└────────┬─────────┤  ├── Phiếu Nhập / Phiếu Xuất / Phiếu Kiểm Kê        │
         │         │  ├── Đơn hàng, Hóa đơn & Khách hàng (Lịch sử mua)   │
         ▼         │  └── Nhân viên, Vai trò & Cấu hình công ty          │
┌──────────────────┴─────────────────────────────────────────────────────┤
│                     BỘ ĐIỀU PHỐI GIAO DIỆN (App Shell)                 │
│  ┌──────────────┐  ┌────────────────────────────────────────────────┐  │
│  │ Sidebar Navy │  │ Header (Tiêu đề, Cảnh báo tồn, User Menu)      │  │
│  │ (#1E3A5F)    │  ├────────────────────────────────────────────────┤  │
│  │ - Tổng quan  │  │ Main Viewport (#F8FAFC)                        │  │
│  │ - Bán hàng   │  │ • Dashboard (6+ KPI, Chart.js, Cảnh báo nhanh) │  │
│  │ - Kho & SP   │  │ • Module Quản lý (Bảng + Bộ lọc + Form Modal)  │  │
│  │ - Nghiệp vụ  │  │ • Module Nghiệp vụ (Phiếu đa dòng + Đối soát)  │  │
│  │ - Báo cáo    │  │ • Báo cáo & Xuất Excel (.xlsx)                 │  │
│  │ - Hệ thống   │  │ • Hóa đơn in ấn & Tem mã vạch SKU              │  │
│  └──────────────┘  └────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

- **Mô hình dữ liệu & Thực thể chính**:
  - **Product**: `id`, `code`, `sku`, `barcode`, `name`, `categoryId`, `productType`, `unit`, `supplierId`, `costPrice`, `sellPrice`, `stockByWarehouse`, `minStock`, `imageUrl`, `description`, `status` (tự động tính `in_stock` | `low_stock` | `out_of_stock` theo tổng tồn so với `minStock`).
  - **Category / Supplier / Warehouse**: Thông tin phân loại thiết bị, đối tác cung ứng và danh sách chi nhánh kho kèm người phụ trách.
  - **StockReceipt (Nhập kho) & StockIssue (Xuất kho)**: Mã phiếu, ngày thực hiện, kho, nhà cung cấp hoặc đơn vị/công trình nhận, nhân viên thực hiện, danh sách dòng hàng (`productId`, `qty`, `unitPrice`), tổng số lượng & tổng giá trị.
  - **Stocktake (Kiểm kê)**: Mã phiếu kiểm kê, kho, ngày, người kiểm, bảng đối chiếu (`systemQty`, `actualQty`, `variance`, `note`) và trạng thái cân bằng kho.
  - **Order & Invoice (Đơn hàng & Hóa đơn)** + **Customer (Khách hàng)**: Thông tin khách hàng, phân loại khách, danh sách sản phẩm mua, thuế/chiết khấu, tổng thanh toán, trạng thái đơn hàng liên kết trực tiếp lịch sử mua của từng khách hàng.
  - **Employee (Nhân viên)**: Mã NV, họ tên, tên đăng nhập, mật khẩu (demo), SĐT, email, vai trò (`Admin`, `Thủ kho`, `Bán hàng`, `Kế toán`), trạng thái khóa/mở và danh sách quyền hạn.
- **Ánh xạ tương tác & Luồng cập nhật trạng thái**:
  - *Tạo phiếu Nhập kho / Xuất kho*: Kiểm tra rỗng, kiểm tra `số lượng xuất <= tồn kho tại kho chọn`; khi lưu sẽ cập nhật đồng thời `stockByWarehouse` của từng sản phẩm và thêm bản ghi vào lịch sử nhập/xuất.
  - *Xử lý Cảnh báo tồn kho*: Trang Cảnh báo lọc tự động sản phẩm có tồn $\le$ mức tối thiểu; nhấn "Nhập bổ sung" sẽ điều hướng sang trang Nhập kho và điền sẵn danh sách sản phẩm thiếu hàng.
  - *Chốt Đơn hàng & Hóa đơn*: Kiểm tra tồn kho trước khi xác nhận/hoàn thành đơn; hiển thị mẫu hóa đơn chuyên nghiệp hỗ trợ in (`window.print()`) và đồng bộ doanh thu lên Dashboard.
  - *Xuất Excel*: Mọi bảng Thống kê tồn kho, Danh sách đơn hàng và Báo cáo đều gọi bộ chuyển đổi bảng dữ liệu sang file `.xlsx` có định dạng cột rõ ràng, giữ nguyên dấu tiếng Việt.
