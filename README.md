# Shoppi Monorepo

Monorepo TypeScript gồm web app Next.js 14, API NestJS 10 và package dùng
chung. Turborepo điều phối các tác vụ, còn pnpm quản lý workspace.

## Yêu cầu

- Node.js 20+
- pnpm 9+

Nếu chưa có pnpm:

```bash
corepack enable
corepack prepare pnpm@9.15.4 --activate
```

Nếu bản Node.js không đi kèm Corepack:

```bash
npm install --global pnpm@9.15.4
```

## Cài đặt và chạy

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm --filter @shoppi/api prisma:deploy
pnpm --filter @shoppi/api prisma:seed
pnpm dev
```

Chỉnh `DATABASE_URL` trong `apps/api/.env` nếu PostgreSQL không chạy với cấu
hình mặc định `postgres:postgres@localhost:5432/shoppi`.

Các service mặc định:

- Web: http://localhost:3000
- API: http://localhost:3001/api
- Health check: http://localhost:3001/api/health
- Products: http://localhost:3001/api/products
- Auth: http://localhost:3001/api/auth

Turborepo sẽ build package phụ thuộc trước rồi chạy web và API song song.

## Scripts

```bash
pnpm dev           # chạy toàn bộ workspace ở chế độ watch
pnpm build         # build shared, web và api
pnpm lint          # lint toàn bộ workspace
pnpm typecheck     # kiểm tra TypeScript
pnpm --filter @shoppi/api test # unit test API
pnpm --filter @shoppi/api test:integration # integration test với PostgreSQL test DB
pnpm format        # format bằng Prettier
pnpm format:check  # kiểm tra định dạng
```

Có thể chạy riêng từng app:

```bash
pnpm --filter @shoppi/web dev
pnpm --filter @shoppi/api dev
pnpm --filter @shoppi/shared build
```

Các lệnh Prisma:

```bash
pnpm --filter @shoppi/api prisma:generate
pnpm --filter @shoppi/api prisma:migrate -- --name <migration-name>
pnpm --filter @shoppi/api prisma:deploy
pnpm --filter @shoppi/api prisma:seed
pnpm --filter @shoppi/api prisma:studio
```

## Authentication

Auth API hỗ trợ local email/password và Google OAuth:

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
GET  /api/auth/google
GET  /api/auth/google/callback
```

- Access token hết hạn sau 15 phút.
- Refresh token hết hạn sau 7 ngày.
- Refresh session được lưu trong Redis theo key
  `refresh:{userId}:{tokenId}`; logout xóa session để thu hồi token.
- Local auth hash password bằng bcrypt. Passport chỉ dùng cho Google OAuth.
- Route cần đăng nhập có thể dùng `JwtGuard` và decorator `@CurrentUser()`.

Cần cấu hình các biến `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`,
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` và `GOOGLE_CALLBACK_URL` trong
`apps/api/.env`.

## Products

```text
GET    /api/products
GET    /api/products/:slug
GET    /api/products/shop/:shopId
POST   /api/products
PATCH  /api/products/:id
DELETE /api/products/:id
```

`GET /api/products` hỗ trợ `category`, `minPrice`, `maxPrice`, `sort`, `page`
và `limit`. Danh sách public chỉ trả sản phẩm `ACTIVE` và được cache trong
Redis 60 giây. Các thao tác tạo, sửa hoặc xóa mềm sẽ invalidate cache danh
sách. `POST`, `PATCH` và `DELETE` yêu cầu access token của seller; seller chỉ
được quản lý sản phẩm thuộc shop của mình.

Integration test sử dụng database PostgreSQL riêng:

```bash
$env:TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/shoppi_test?schema=public"
pnpm --filter @shoppi/api test:integration
```

Không dùng database development/production cho `TEST_DATABASE_URL`, vì test sẽ
xóa dữ liệu giữa các test case.

## Web

`apps/web` hiện có các luồng chính:

```text
/                         Trang chủ
/products                 Danh sách, filter, sort, pagination
/products/:slug           Chi tiết sản phẩm, thêm vào giỏ
/products/shop/:shopId    Sản phẩm công khai của shop
/login                    Đăng nhập
/register                 Đăng ký
/cart                     Giỏ hàng
/checkout                 Thanh toán
/orders                   Đơn mua của buyer
/seller                   Kênh người bán
/seller/products          Quản lý sản phẩm theo shopId
/seller/products/new      Tạo sản phẩm
/seller/products/:id/edit Sửa sản phẩm
/seller/orders            Quản lý đơn seller
/seller/shop              Placeholder thiết lập shop
/admin                    Placeholder quản trị
```

Các trang buyer/seller gọi API thật khi backend, PostgreSQL và Redis đang chạy.
Trong giai đoạn MVP, token được lưu ở `localStorage` và có retry refresh token
cơ bản. Production nên chuyển sang httpOnly cookie/session strategy. Một số UI
như `admin`, `seller/shop`, upload ảnh, review và payment redirect đang là vị trí
chờ vì backend chưa có module tương ứng.

## Cart và Orders

```text
POST   /api/cart/add
DELETE /api/cart/item/:productId
GET    /api/cart

POST  /api/orders/checkout
PATCH /api/orders/:id/status
GET   /api/orders
GET   /api/seller/orders
```

Giỏ hàng được lưu tại Redis với key `cart:{userId}`. Các thay đổi giỏ và thao
tác lấy giỏ khi checkout dùng Redis `WATCH` để tránh lost update hoặc hai
checkout cùng tiêu thụ một giỏ.

Checkout nhóm sản phẩm theo shop và tạo một order cho mỗi shop trong cùng
Prisma transaction. Stock được trừ bằng optimistic locking:

```text
UPDATE Product
SET stock = stock - quantity, version = version + 1
WHERE id = productId
  AND version = expectedVersion
  AND stock >= quantity
```

Nếu một sản phẩm thay đổi stock đồng thời, toàn bộ checkout rollback và giỏ
được phục hồi. State machine:

`voucherCode` được lưu cùng order để VoucherModule xử lý/đối soát về sau; phiên
bản hiện tại chưa áp dụng giảm giá vì chưa có model voucher.

```text
PENDING   -> CONFIRMED  (seller/admin)
PENDING   -> CANCELLED  (buyer, seller hoặc admin)
CONFIRMED -> SHIPPING   (seller/admin)
SHIPPING  -> DELIVERED  (buyer xác nhận hoặc admin/system)
```

## Cấu trúc thư mục

```text
.
├── apps
│   ├── api
│   │   ├── src
│   │   │   ├── modules
│   │   │   │   ├── health
│   │   │   │   └── products
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── prisma
│   │   │   ├── migrations
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   ├── nest-cli.json
│   │   └── package.json
│   └── web
│       ├── app
│       ├── components
│       │   └── ui
│       ├── lib
│       ├── components.json
│       ├── tailwind.config.ts
│       └── package.json
├── packages
│   └── shared
│       ├── src
│       │   ├── dtos
│       │   ├── types
│       │   └── index.ts
│       └── package.json
├── .eslintrc.cjs
├── .prettierrc.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

## Ghi chú

- `apps/web` dùng Next.js App Router, Tailwind CSS và cấu hình shadcn/ui
  trong `components.json`.
- `apps/api` chia theo feature module để dễ mở rộng.
- Prisma dùng PostgreSQL; migration ban đầu tạo constraints, indexes và toàn bộ
  quan hệ. Seed có 1 admin, 2 category, 2 shop và 5 sản phẩm.
- `packages/shared` là nguồn types/DTOs dùng chung qua package
  `@shoppi/shared`.
- ESLint, Prettier và TypeScript base config được quản lý từ root.
