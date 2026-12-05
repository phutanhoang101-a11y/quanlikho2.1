-- Script khởi tạo cơ sở dữ liệu Microsoft SQL Server (SSMS 21)
-- Hệ thống Quản lý Kho & Bán hàng - Công ty TNHH Thương mại & Phát triển Khánh Linh

IF DB_ID(N'khanhlinh_erp') IS NULL
  CREATE DATABASE khanhlinh_erp;
GO

USE khanhlinh_erp;
GO

IF OBJECT_ID(N'dbo.company_settings', N'U') IS NULL
CREATE TABLE company_settings (
  id INT PRIMARY KEY DEFAULT 1,
  company_name NVARCHAR(255) NOT NULL,
  short_name NVARCHAR(100) NOT NULL,
  tax_code NVARCHAR(50),
  phone NVARCHAR(50),
  email NVARCHAR(150),
  address NVARCHAR(500),
  default_min_stock INT NOT NULL DEFAULT 10,
  vat_default INT NOT NULL DEFAULT 10
);

IF OBJECT_ID(N'dbo.employees', N'U') IS NULL
CREATE TABLE employees (
  id NVARCHAR(64) PRIMARY KEY,
  code NVARCHAR(32) NOT NULL UNIQUE,
  full_name NVARCHAR(150) NOT NULL,
  username NVARCHAR(100) NOT NULL UNIQUE,
  password_hash NVARCHAR(255) NOT NULL,
  phone NVARCHAR(50),
  email NVARCHAR(150),
  role NVARCHAR(50) NOT NULL,
  status NVARCHAR(20) NOT NULL DEFAULT 'active',
  avatar_url NVARCHAR(MAX),
  permissions_json NVARCHAR(MAX) NOT NULL
);

IF OBJECT_ID(N'dbo.suppliers', N'U') IS NULL
CREATE TABLE suppliers (
  id NVARCHAR(64) PRIMARY KEY,
  code NVARCHAR(32) NOT NULL UNIQUE,
  name NVARCHAR(200) NOT NULL,
  contact_name NVARCHAR(150),
  phone NVARCHAR(50),
  email NVARCHAR(150),
  address NVARCHAR(500),
  status NVARCHAR(20) NOT NULL DEFAULT 'active'
);

IF OBJECT_ID(N'dbo.customers', N'U') IS NULL
CREATE TABLE customers (
  id NVARCHAR(64) PRIMARY KEY,
  code NVARCHAR(32) NOT NULL UNIQUE,
  name NVARCHAR(200) NOT NULL,
  type NVARCHAR(50) NOT NULL,
  phone NVARCHAR(50) NOT NULL,
  email NVARCHAR(150),
  address NVARCHAR(500),
  tax_code NVARCHAR(50)
);

IF OBJECT_ID(N'dbo.products', N'U') IS NULL
CREATE TABLE products (
  id NVARCHAR(64) PRIMARY KEY,
  code NVARCHAR(32) NOT NULL UNIQUE,
  sku NVARCHAR(64) NOT NULL UNIQUE,
  barcode NVARCHAR(64) NOT NULL,
  name NVARCHAR(255) NOT NULL,
  product_group NVARCHAR(150) NOT NULL,
  product_type NVARCHAR(150),
  unit NVARCHAR(50) NOT NULL,
  supplier_id NVARCHAR(64) NOT NULL REFERENCES suppliers(id),
  cost_price BIGINT NOT NULL DEFAULT 0,
  sell_price BIGINT NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  min_stock INT NOT NULL DEFAULT 10,
  image_url NVARCHAR(MAX),
  description NVARCHAR(MAX)
);

IF OBJECT_ID(N'dbo.stock_in_receipts', N'U') IS NULL
CREATE TABLE stock_in_receipts (
  id NVARCHAR(64) PRIMARY KEY,
  code NVARCHAR(50) NOT NULL UNIQUE,
  receipt_date DATE NOT NULL,
  supplier_id NVARCHAR(64) NOT NULL REFERENCES suppliers(id),
  staff_id NVARCHAR(64) NOT NULL,
  staff_name NVARCHAR(150) NOT NULL,
  note NVARCHAR(500),
  total_quantity INT NOT NULL,
  total_amount BIGINT NOT NULL
);

IF OBJECT_ID(N'dbo.stock_in_items', N'U') IS NULL
CREATE TABLE stock_in_items (
  id INT IDENTITY(1,1) PRIMARY KEY,
  receipt_id NVARCHAR(64) NOT NULL REFERENCES stock_in_receipts(id) ON DELETE CASCADE,
  product_id NVARCHAR(64) NOT NULL REFERENCES products(id),
  quantity INT NOT NULL,
  unit_price BIGINT NOT NULL
);

IF OBJECT_ID(N'dbo.stock_out_receipts', N'U') IS NULL
CREATE TABLE stock_out_receipts (
  id NVARCHAR(64) PRIMARY KEY,
  code NVARCHAR(50) NOT NULL UNIQUE,
  receipt_date DATE NOT NULL,
  staff_id NVARCHAR(64) NOT NULL,
  staff_name NVARCHAR(150) NOT NULL,
  recipient NVARCHAR(255) NOT NULL,
  reason NVARCHAR(500),
  note NVARCHAR(500),
  total_quantity INT NOT NULL,
  total_amount BIGINT NOT NULL,
  linked_order_code NVARCHAR(50)
);

IF OBJECT_ID(N'dbo.stock_out_items', N'U') IS NULL
CREATE TABLE stock_out_items (
  id INT IDENTITY(1,1) PRIMARY KEY,
  receipt_id NVARCHAR(64) NOT NULL REFERENCES stock_out_receipts(id) ON DELETE CASCADE,
  product_id NVARCHAR(64) NOT NULL REFERENCES products(id),
  quantity INT NOT NULL,
  unit_price BIGINT NOT NULL
);

IF OBJECT_ID(N'dbo.stocktakes', N'U') IS NULL
CREATE TABLE stocktakes (
  id NVARCHAR(64) PRIMARY KEY,
  code NVARCHAR(50) NOT NULL UNIQUE,
  stocktake_date DATE NOT NULL,
  staff_id NVARCHAR(64) NOT NULL,
  staff_name NVARCHAR(150) NOT NULL,
  reconciled BIT NOT NULL DEFAULT 0,
  note NVARCHAR(500)
);

IF OBJECT_ID(N'dbo.stocktake_lines', N'U') IS NULL
CREATE TABLE stocktake_lines (
  id INT IDENTITY(1,1) PRIMARY KEY,
  stocktake_id NVARCHAR(64) NOT NULL REFERENCES stocktakes(id) ON DELETE CASCADE,
  product_id NVARCHAR(64) NOT NULL REFERENCES products(id),
  system_qty INT NOT NULL,
  actual_qty INT NOT NULL,
  variance INT NOT NULL,
  note NVARCHAR(500)
);

IF OBJECT_ID(N'dbo.orders', N'U') IS NULL
CREATE TABLE orders (
  id NVARCHAR(64) PRIMARY KEY,
  order_code NVARCHAR(50) NOT NULL UNIQUE,
  invoice_code NVARCHAR(50) NOT NULL UNIQUE,
  order_date DATE NOT NULL,
  customer_id NVARCHAR(64) NOT NULL REFERENCES customers(id),
  staff_id NVARCHAR(64) NOT NULL,
  staff_name NVARCHAR(150) NOT NULL,
  payment_method NVARCHAR(50) NOT NULL,
  vat_rate INT NOT NULL DEFAULT 10,
  discount BIGINT NOT NULL DEFAULT 0,
  status NVARCHAR(30) NOT NULL,
  note NVARCHAR(500),
  subtotal BIGINT NOT NULL,
  vat_amount BIGINT NOT NULL,
  total_amount BIGINT NOT NULL
);

IF OBJECT_ID(N'dbo.order_items', N'U') IS NULL
CREATE TABLE order_items (
  id INT IDENTITY(1,1) PRIMARY KEY,
  order_id NVARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id NVARCHAR(64) NOT NULL REFERENCES products(id),
  quantity INT NOT NULL,
  unit_price BIGINT NOT NULL
);
GO