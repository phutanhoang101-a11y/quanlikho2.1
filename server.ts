import 'dotenv/config';
import bcrypt from 'bcryptjs';
import express from 'express';
import fs from 'fs';
import sql from 'mssql';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  INITIAL_CUSTOMERS,
  INITIAL_EMPLOYEES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_STOCKTAKES,
  INITIAL_STOCK_IN,
  INITIAL_STOCK_OUT,
  INITIAL_SUPPLIERS,
} from './src/data/seedData';
import { ALL_PERMISSION_KEYS, generateNextCode } from './src/utils/format';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isMssqlConfigured = Boolean(process.env.MSSQL_SERVER && process.env.MSSQL_DATABASE);

let poolPromise: Promise<sql.ConnectionPool> | null = null;

function buildSqlConfig(): sql.config {
  return {
    user: process.env.MSSQL_USER || 'sa',
    password: process.env.MSSQL_PASSWORD || '',
    server: process.env.MSSQL_SERVER || 'localhost',
    port: Number(process.env.MSSQL_PORT || 1433),
    database: process.env.MSSQL_DATABASE || 'khanhlinh_erp',
    options: {
      encrypt: process.env.MSSQL_ENCRYPT === 'true',
      trustServerCertificate: true,
    },
  };
}

async function ensureSchema(pool: sql.ConnectionPool) {
  await pool.request().batch(`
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
  `);
}

async function seedInitialData(pool: sql.ConnectionPool, forceReset = false) {
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    if (forceReset) {
      await new sql.Request(tx).batch(`
        DELETE FROM order_items;
        DELETE FROM orders;
        DELETE FROM stocktake_lines;
        DELETE FROM stocktakes;
        DELETE FROM stock_out_items;
        DELETE FROM stock_out_receipts;
        DELETE FROM stock_in_items;
        DELETE FROM stock_in_receipts;
        DELETE FROM products;
        DELETE FROM customers;
        DELETE FROM suppliers;
        DELETE FROM employees;
        DELETE FROM company_settings;
      `);
    }

    const settingsCount = (await new sql.Request(tx).query('SELECT COUNT(*) AS cnt FROM company_settings')).recordset[0].cnt;
    if (settingsCount === 0) {
      await new sql.Request(tx)
        .input('companyName', sql.NVarChar, INITIAL_SETTINGS.companyName)
        .input('shortName', sql.NVarChar, INITIAL_SETTINGS.shortName)
        .input('taxCode', sql.NVarChar, INITIAL_SETTINGS.taxCode)
        .input('phone', sql.NVarChar, INITIAL_SETTINGS.phone)
        .input('email', sql.NVarChar, INITIAL_SETTINGS.email)
        .input('address', sql.NVarChar, INITIAL_SETTINGS.address)
        .input('defaultMinStock', sql.Int, INITIAL_SETTINGS.defaultMinStock)
        .input('vatDefault', sql.Int, INITIAL_SETTINGS.vatDefault)
        .query(`
          INSERT INTO company_settings (id, company_name, short_name, tax_code, phone, email, address, default_min_stock, vat_default)
          VALUES (1, @companyName, @shortName, @taxCode, @phone, @email, @address, @defaultMinStock, @vatDefault)
        `);
    }

    const empCount = (await new sql.Request(tx).query('SELECT COUNT(*) AS cnt FROM employees')).recordset[0].cnt;
    if (empCount === 0) {
      for (const emp of INITIAL_EMPLOYEES) {
        const hash = await bcrypt.hash(emp.password, 10);
        await new sql.Request(tx)
          .input('id', sql.NVarChar, emp.id)
          .input('code', sql.NVarChar, emp.code)
          .input('fullName', sql.NVarChar, emp.fullName)
          .input('username', sql.NVarChar, emp.username)
          .input('passwordHash', sql.NVarChar, hash)
          .input('phone', sql.NVarChar, emp.phone)
          .input('email', sql.NVarChar, emp.email)
          .input('role', sql.NVarChar, emp.role)
          .input('status', sql.NVarChar, emp.status)
          .input('avatarUrl', sql.NVarChar, emp.avatarUrl)
          .input('permissionsJson', sql.NVarChar, JSON.stringify(emp.permissions))
          .query(`
            INSERT INTO employees (id, code, full_name, username, password_hash, phone, email, role, status, avatar_url, permissions_json)
            VALUES (@id, @code, @fullName, @username, @passwordHash, @phone, @email, @role, @status, @avatarUrl, @permissionsJson)
          `);
      }
    }

    const supCount = (await new sql.Request(tx).query('SELECT COUNT(*) AS cnt FROM suppliers')).recordset[0].cnt;
    if (supCount === 0) {
      for (const s of INITIAL_SUPPLIERS) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar, s.id)
          .input('code', sql.NVarChar, s.code)
          .input('name', sql.NVarChar, s.name)
          .input('contactName', sql.NVarChar, s.contactName)
          .input('phone', sql.NVarChar, s.phone)
          .input('email', sql.NVarChar, s.email)
          .input('address', sql.NVarChar, s.address)
          .input('status', sql.NVarChar, s.status)
          .query(`
            INSERT INTO suppliers (id, code, name, contact_name, phone, email, address, status)
            VALUES (@id, @code, @name, @contactName, @phone, @email, @address, @status)
          `);
      }
    }

    const cusCount = (await new sql.Request(tx).query('SELECT COUNT(*) AS cnt FROM customers')).recordset[0].cnt;
    if (cusCount === 0) {
      for (const c of INITIAL_CUSTOMERS) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar, c.id)
          .input('code', sql.NVarChar, c.code)
          .input('name', sql.NVarChar, c.name)
          .input('type', sql.NVarChar, c.type)
          .input('phone', sql.NVarChar, c.phone)
          .input('email', sql.NVarChar, c.email)
          .input('address', sql.NVarChar, c.address)
          .input('taxCode', sql.NVarChar, c.taxCode || '')
          .query(`
            INSERT INTO customers (id, code, name, type, phone, email, address, tax_code)
            VALUES (@id, @code, @name, @type, @phone, @email, @address, @taxCode)
          `);
      }
    }

    const prodCount = (await new sql.Request(tx).query('SELECT COUNT(*) AS cnt FROM products')).recordset[0].cnt;
    if (prodCount === 0) {
      for (const p of INITIAL_PRODUCTS) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar, p.id)
          .input('code', sql.NVarChar, p.code)
          .input('sku', sql.NVarChar, p.sku)
          .input('barcode', sql.NVarChar, p.barcode)
          .input('name', sql.NVarChar, p.name)
          .input('productGroup', sql.NVarChar, p.productGroup)
          .input('productType', sql.NVarChar, p.productType)
          .input('unit', sql.NVarChar, p.unit)
          .input('supplierId', sql.NVarChar, p.supplierId)
          .input('costPrice', sql.BigInt, p.costPrice)
          .input('sellPrice', sql.BigInt, p.sellPrice)
          .input('stock', sql.Int, p.stock)
          .input('minStock', sql.Int, p.minStock)
          .input('imageUrl', sql.NVarChar, p.imageUrl)
          .input('description', sql.NVarChar, p.description)
          .query(`
            INSERT INTO products (id, code, sku, barcode, name, product_group, product_type, unit, supplier_id, cost_price, sell_price, stock, min_stock, image_url, description)
            VALUES (@id, @code, @sku, @barcode, @name, @productGroup, @productType, @unit, @supplierId, @costPrice, @sellPrice, @stock, @minStock, @imageUrl, @description)
          `);
      }

      for (const r of INITIAL_STOCK_IN) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar, r.id)
          .input('code', sql.NVarChar, r.code)
          .input('date', sql.Date, r.date)
          .input('supplierId', sql.NVarChar, r.supplierId)
          .input('staffId', sql.NVarChar, r.staffId)
          .input('staffName', sql.NVarChar, r.staffName)
          .input('note', sql.NVarChar, r.note)
          .input('totalQuantity', sql.Int, r.totalQuantity)
          .input('totalAmount', sql.BigInt, r.totalAmount)
          .query(`
            INSERT INTO stock_in_receipts (id, code, receipt_date, supplier_id, staff_id, staff_name, note, total_quantity, total_amount)
            VALUES (@id, @code, @date, @supplierId, @staffId, @staffName, @note, @totalQuantity, @totalAmount)
          `);
        for (const it of r.items) {
          await new sql.Request(tx)
            .input('receiptId', sql.NVarChar, r.id)
            .input('productId', sql.NVarChar, it.productId)
            .input('quantity', sql.Int, it.quantity)
            .input('unitPrice', sql.BigInt, it.unitPrice)
            .query(`
              INSERT INTO stock_in_items (receipt_id, product_id, quantity, unit_price)
              VALUES (@receiptId, @productId, @quantity, @unitPrice)
            `);
        }
      }

      for (const r of INITIAL_STOCK_OUT) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar, r.id)
          .input('code', sql.NVarChar, r.code)
          .input('date', sql.Date, r.date)
          .input('staffId', sql.NVarChar, r.staffId)
          .input('staffName', sql.NVarChar, r.staffName)
          .input('recipient', sql.NVarChar, r.recipient)
          .input('reason', sql.NVarChar, r.reason)
          .input('note', sql.NVarChar, r.note)
          .input('totalQuantity', sql.Int, r.totalQuantity)
          .input('totalAmount', sql.BigInt, r.totalAmount)
          .input('linkedOrderCode', sql.NVarChar, r.linkedOrderCode || null)
          .query(`
            INSERT INTO stock_out_receipts (id, code, receipt_date, staff_id, staff_name, recipient, reason, note, total_quantity, total_amount, linked_order_code)
            VALUES (@id, @code, @date, @staffId, @staffName, @recipient, @reason, @note, @totalQuantity, @totalAmount, @linkedOrderCode)
          `);
        for (const it of r.items) {
          await new sql.Request(tx)
            .input('receiptId', sql.NVarChar, r.id)
            .input('productId', sql.NVarChar, it.productId)
            .input('quantity', sql.Int, it.quantity)
            .input('unitPrice', sql.BigInt, it.unitPrice)
            .query(`
              INSERT INTO stock_out_items (receipt_id, product_id, quantity, unit_price)
              VALUES (@receiptId, @productId, @quantity, @unitPrice)
            `);
        }
      }

      for (const st of INITIAL_STOCKTAKES) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar, st.id)
          .input('code', sql.NVarChar, st.code)
          .input('date', sql.Date, st.date)
          .input('staffId', sql.NVarChar, st.staffId)
          .input('staffName', sql.NVarChar, st.staffName)
          .input('reconciled', sql.Bit, st.reconciled ? 1 : 0)
          .input('note', sql.NVarChar, st.note)
          .query(`
            INSERT INTO stocktakes (id, code, stocktake_date, staff_id, staff_name, reconciled, note)
            VALUES (@id, @code, @date, @staffId, @staffName, @reconciled, @note)
          `);
        for (const ln of st.lines) {
          await new sql.Request(tx)
            .input('stocktakeId', sql.NVarChar, st.id)
            .input('productId', sql.NVarChar, ln.productId)
            .input('systemQty', sql.Int, ln.systemQty)
            .input('actualQty', sql.Int, ln.actualQty)
            .input('variance', sql.Int, ln.variance)
            .input('note', sql.NVarChar, ln.note)
            .query(`
              INSERT INTO stocktake_lines (stocktake_id, product_id, system_qty, actual_qty, variance, note)
              VALUES (@stocktakeId, @productId, @systemQty, @actualQty, @variance, @note)
            `);
        }
      }

      for (const o of INITIAL_ORDERS) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar, o.id)
          .input('orderCode', sql.NVarChar, o.orderCode)
          .input('invoiceCode', sql.NVarChar, o.invoiceCode)
          .input('date', sql.Date, o.date)
          .input('customerId', sql.NVarChar, o.customerId)
          .input('staffId', sql.NVarChar, o.staffId)
          .input('staffName', sql.NVarChar, o.staffName)
          .input('paymentMethod', sql.NVarChar, o.paymentMethod)
          .input('vatRate', sql.Int, o.vatRate)
          .input('discount', sql.BigInt, o.discount)
          .input('status', sql.NVarChar, o.status)
          .input('note', sql.NVarChar, o.note)
          .input('subtotal', sql.BigInt, o.subtotal)
          .input('vatAmount', sql.BigInt, o.vatAmount)
          .input('totalAmount', sql.BigInt, o.totalAmount)
          .query(`
            INSERT INTO orders (id, order_code, invoice_code, order_date, customer_id, staff_id, staff_name, payment_method, vat_rate, discount, status, note, subtotal, vat_amount, total_amount)
            VALUES (@id, @orderCode, @invoiceCode, @date, @customerId, @staffId, @staffName, @paymentMethod, @vatRate, @discount, @status, @note, @subtotal, @vatAmount, @totalAmount)
          `);
        for (const it of o.items) {
          await new sql.Request(tx)
            .input('orderId', sql.NVarChar, o.id)
            .input('productId', sql.NVarChar, it.productId)
            .input('quantity', sql.Int, it.quantity)
            .input('unitPrice', sql.BigInt, it.unitPrice)
            .query(`
              INSERT INTO order_items (order_id, product_id, quantity, unit_price)
              VALUES (@orderId, @productId, @quantity, @unitPrice)
            `);
        }
      }
    }

    await tx.commit();
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

async function getPool(): Promise<sql.ConnectionPool | null> {
  if (!isMssqlConfigured) return null;
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(buildSqlConfig())
      .connect()
      .then(async (pool) => {
        console.log('Da ket noi SQL Server thanh cong!');
        await ensureSchema(pool);
        await seedInitialData(pool, false);
        return pool;
      })
      .catch((err) => {
        poolPromise = null;
        throw err;
      });
  }
  return poolPromise;
}

async function fetchFullBootstrap(pool: sql.ConnectionPool) {
  const [
    settingsRes,
    empRes,
    supRes,
    cusRes,
    prodRes,
    inRes,
    inItemsRes,
    outRes,
    outItemsRes,
    stRes,
    stLinesRes,
    ordRes,
    ordItemsRes,
  ] = await Promise.all([
    pool.request().query('SELECT TOP 1 * FROM company_settings WHERE id = 1'),
    pool.request().query('SELECT * FROM employees ORDER BY code ASC'),
    pool.request().query('SELECT * FROM suppliers ORDER BY code ASC'),
    pool.request().query('SELECT * FROM customers ORDER BY code ASC'),
    pool.request().query('SELECT * FROM products ORDER BY code ASC'),
    pool.request().query('SELECT *, CONVERT(VARCHAR(10), receipt_date, 23) AS iso_date FROM stock_in_receipts ORDER BY receipt_date DESC, id DESC'),
    pool.request().query('SELECT * FROM stock_in_items ORDER BY id ASC'),
    pool.request().query('SELECT *, CONVERT(VARCHAR(10), receipt_date, 23) AS iso_date FROM stock_out_receipts ORDER BY receipt_date DESC, id DESC'),
    pool.request().query('SELECT * FROM stock_out_items ORDER BY id ASC'),
    pool.request().query('SELECT *, CONVERT(VARCHAR(10), stocktake_date, 23) AS iso_date FROM stocktakes ORDER BY stocktake_date DESC, id DESC'),
    pool.request().query('SELECT * FROM stocktake_lines ORDER BY id ASC'),
    pool.request().query('SELECT *, CONVERT(VARCHAR(10), order_date, 23) AS iso_date FROM orders ORDER BY order_date DESC, id DESC'),
    pool.request().query('SELECT * FROM order_items ORDER BY id ASC'),
  ]);

  const sRow = settingsRes.recordset[0];
  const settings = sRow
    ? {
        companyName: sRow.company_name,
        shortName: sRow.short_name,
        taxCode: sRow.tax_code || '',
        phone: sRow.phone || '',
        email: sRow.email || '',
        address: sRow.address || '',
        defaultMinStock: Number(sRow.default_min_stock || 10),
        vatDefault: Number(sRow.vat_default || 10),
      }
    : INITIAL_SETTINGS;

  const employees = empRes.recordset.map((e) => ({
    id: e.id,
    code: e.code,
    fullName: e.full_name,
    username: e.username,
    password: '',
    phone: e.phone || '',
    email: e.email || '',
    role: e.role,
    status: e.status,
    avatarUrl: e.avatar_url || '',
    permissions: JSON.parse(e.permissions_json || '[]'),
  }));

  const suppliers = supRes.recordset.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    contactName: s.contact_name || '',
    phone: s.phone || '',
    email: s.email || '',
    address: s.address || '',
    status: s.status,
  }));

  const customers = cusRes.recordset.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    type: c.type,
    phone: c.phone,
    email: c.email || '',
    address: c.address || '',
    taxCode: c.tax_code || '',
  }));

  const products = prodRes.recordset.map((p) => ({
    id: p.id,
    code: p.code,
    sku: p.sku,
    barcode: p.barcode,
    name: p.name,
    productGroup: p.product_group,
    productType: p.product_type || '',
    unit: p.unit,
    supplierId: p.supplier_id,
    costPrice: Number(p.cost_price || 0),
    sellPrice: Number(p.sell_price || 0),
    stock: Number(p.stock || 0),
    minStock: Number(p.min_stock || 0),
    imageUrl: p.image_url || '',
    description: p.description || '',
  }));

  const stockInReceipts = inRes.recordset.map((r) => ({
    id: r.id,
    code: r.code,
    date: r.iso_date,
    supplierId: r.supplier_id,
    staffId: r.staff_id,
    staffName: r.staff_name,
    note: r.note || '',
    totalQuantity: Number(r.total_quantity || 0),
    totalAmount: Number(r.total_amount || 0),
    items: inItemsRes.recordset
      .filter((it) => it.receipt_id === r.id)
      .map((it) => ({
        productId: it.product_id,
        quantity: Number(it.quantity),
        unitPrice: Number(it.unit_price),
      })),
  }));

  const stockOutReceipts = outRes.recordset.map((r) => ({
    id: r.id,
    code: r.code,
    date: r.iso_date,
    staffId: r.staff_id,
    staffName: r.staff_name,
    recipient: r.recipient,
    reason: r.reason || '',
    note: r.note || '',
    totalQuantity: Number(r.total_quantity || 0),
    totalAmount: Number(r.total_amount || 0),
    linkedOrderCode: r.linked_order_code || undefined,
    items: outItemsRes.recordset
      .filter((it) => it.receipt_id === r.id)
      .map((it) => ({
        productId: it.product_id,
        quantity: Number(it.quantity),
        unitPrice: Number(it.unit_price),
      })),
  }));

  const stocktakes = stRes.recordset.map((st) => ({
    id: st.id,
    code: st.code,
    date: st.iso_date,
    staffId: st.staff_id,
    staffName: st.staff_name,
    reconciled: Boolean(st.reconciled),
    note: st.note || '',
    lines: stLinesRes.recordset
      .filter((ln) => ln.stocktake_id === st.id)
      .map((ln) => ({
        productId: ln.product_id,
        systemQty: Number(ln.system_qty),
        actualQty: Number(ln.actual_qty),
        variance: Number(ln.variance),
        note: ln.note || '',
      })),
  }));

  const orders = ordRes.recordset.map((o) => ({
    id: o.id,
    orderCode: o.order_code,
    invoiceCode: o.invoice_code,
    date: o.iso_date,
    customerId: o.customer_id,
    staffId: o.staff_id,
    staffName: o.staff_name,
    paymentMethod: o.payment_method,
    vatRate: Number(o.vat_rate || 0),
    discount: Number(o.discount || 0),
    status: o.status,
    note: o.note || '',
    subtotal: Number(o.subtotal || 0),
    vatAmount: Number(o.vat_amount || 0),
    totalAmount: Number(o.total_amount || 0),
    items: ordItemsRes.recordset
      .filter((it) => it.order_id === o.id)
      .map((it) => ({
        productId: it.product_id,
        quantity: Number(it.quantity),
        unitPrice: Number(it.unit_price),
      })),
  }));

  return {
    settings,
    employees,
    suppliers,
    customers,
    products,
    stockInReceipts,
    stockOutReceipts,
    stocktakes,
    orders,
  };
}

function formatSqlError(err: unknown): string {
  const msg = (err as Error)?.message || 'Lỗi xử lý cơ sở dữ liệu.';
  if (msg.includes('REFERENCE constraint') || msg.includes('FOREIGN KEY')) {
    return 'Không thể xóa vì bản ghi này đang được sử dụng trong đơn hàng hoặc phiếu kho.';
  }
  if (msg.includes('UNIQUE KEY') || msg.includes('duplicate')) {
    return 'Mã hoặc tên đăng nhập đã tồn tại trong cơ sở dữ liệu.';
  }
  return msg;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  const requirePool = async (res: express.Response): Promise<sql.ConnectionPool | null> => {
    try {
      const pool = await getPool();
      if (!pool) {
        res.status(503).json({ ok: false, mode: 'local', error: 'Chưa cấu hình kết nối SQL Server.' });
        return null;
      }
      return pool;
    } catch (err) {
      res.status(500).json({ ok: false, error: formatSqlError(err) });
      return null;
    }
  };

  app.get('/api/health', async (_req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const result = await pool.request().query('SELECT DB_NAME() AS dbName');
      res.json({ ok: true, database: result.recordset[0].dbName, mode: 'mssql' });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.get('/api/bootstrap', async (_req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const data = await fetchFullBootstrap(pool);
      res.json({ ok: true, data });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.post('/api/login', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const { username, password } = req.body;
      const result = await pool
        .request()
        .input('username', sql.NVarChar, String(username || '').trim().toLowerCase())
        .query('SELECT * FROM employees WHERE LOWER(username) = @username');
      const user = result.recordset[0];
      if (!user || !(await bcrypt.compare(String(password || ''), user.password_hash))) {
        return res.status(401).json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
      }
      if (user.status === 'locked') {
        return res.status(403).json({ ok: false, error: 'Tài khoản này đang bị khóa. Vui lòng liên hệ Quản trị viên.' });
      }
      res.json({
        ok: true,
        user: {
          id: user.id,
          code: user.code,
          fullName: user.full_name,
          username: user.username,
          password: '',
          phone: user.phone || '',
          email: user.email || '',
          role: user.role,
          status: user.status,
          avatarUrl: user.avatar_url || '',
          permissions: JSON.parse(user.permissions_json || '[]'),
        },
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.post('/api/account/password', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const { userId, currentPwd, newPwd } = req.body;
      const result = await pool.request().input('id', sql.NVarChar, userId).query('SELECT password_hash FROM employees WHERE id = @id');
      const row = result.recordset[0];
      if (!row || !(await bcrypt.compare(String(currentPwd || ''), row.password_hash))) {
        return res.status(400).json({ ok: false, error: 'Mật khẩu hiện tại không đúng.' });
      }
      const nextHash = await bcrypt.hash(String(newPwd), 10);
      await pool
        .request()
        .input('id', sql.NVarChar, userId)
        .input('hash', sql.NVarChar, nextHash)
        .query('UPDATE employees SET password_hash = @hash WHERE id = @id');
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.post('/api/account/avatar', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const { userId, avatarUrl } = req.body;
      await pool
        .request()
        .input('id', sql.NVarChar, userId)
        .input('avatarUrl', sql.NVarChar, avatarUrl || '')
        .query('UPDATE employees SET avatar_url = @avatarUrl WHERE id = @id');
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Products
  app.post('/api/products', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const p = req.body;
      const id = p.id || `prod-${Date.now()}`;
      if (p.id) {
        await pool
          .request()
          .input('id', sql.NVarChar, id)
          .input('code', sql.NVarChar, p.code)
          .input('sku', sql.NVarChar, p.sku)
          .input('barcode', sql.NVarChar, p.barcode)
          .input('name', sql.NVarChar, p.name)
          .input('productGroup', sql.NVarChar, p.productGroup)
          .input('productType', sql.NVarChar, p.productType || '')
          .input('unit', sql.NVarChar, p.unit)
          .input('supplierId', sql.NVarChar, p.supplierId)
          .input('costPrice', sql.BigInt, Number(p.costPrice || 0))
          .input('sellPrice', sql.BigInt, Number(p.sellPrice || 0))
          .input('stock', sql.Int, Number(p.stock || 0))
          .input('minStock', sql.Int, Number(p.minStock || 0))
          .input('imageUrl', sql.NVarChar, p.imageUrl || '')
          .input('description', sql.NVarChar, p.description || '')
          .query(`
            UPDATE products
            SET code=@code, sku=@sku, barcode=@barcode, name=@name, product_group=@productGroup,
                product_type=@productType, unit=@unit, supplier_id=@supplierId, cost_price=@costPrice,
                sell_price=@sellPrice, stock=@stock, min_stock=@minStock, image_url=@imageUrl, description=@description
            WHERE id=@id
          `);
      } else {
        await pool
          .request()
          .input('id', sql.NVarChar, id)
          .input('code', sql.NVarChar, p.code)
          .input('sku', sql.NVarChar, p.sku)
          .input('barcode', sql.NVarChar, p.barcode)
          .input('name', sql.NVarChar, p.name)
          .input('productGroup', sql.NVarChar, p.productGroup)
          .input('productType', sql.NVarChar, p.productType || '')
          .input('unit', sql.NVarChar, p.unit)
          .input('supplierId', sql.NVarChar, p.supplierId)
          .input('costPrice', sql.BigInt, Number(p.costPrice || 0))
          .input('sellPrice', sql.BigInt, Number(p.sellPrice || 0))
          .input('stock', sql.Int, Number(p.stock || 0))
          .input('minStock', sql.Int, Number(p.minStock || 0))
          .input('imageUrl', sql.NVarChar, p.imageUrl || '')
          .input('description', sql.NVarChar, p.description || '')
          .query(`
            INSERT INTO products (id, code, sku, barcode, name, product_group, product_type, unit, supplier_id, cost_price, sell_price, stock, min_stock, image_url, description)
            VALUES (@id, @code, @sku, @barcode, @name, @productGroup, @productType, @unit, @supplierId, @costPrice, @sellPrice, @stock, @minStock, @imageUrl, @description)
          `);
      }
      res.json({ ok: true, id });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.delete('/api/products/:id', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      await pool.request().input('id', sql.NVarChar, req.params.id).query('DELETE FROM products WHERE id = @id');
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Suppliers
  app.post('/api/suppliers', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const s = req.body;
      const id = s.id || `sup-${Date.now()}`;
      if (s.id) {
        await pool
          .request()
          .input('id', sql.NVarChar, id)
          .input('code', sql.NVarChar, s.code)
          .input('name', sql.NVarChar, s.name)
          .input('contactName', sql.NVarChar, s.contactName || '')
          .input('phone', sql.NVarChar, s.phone || '')
          .input('email', sql.NVarChar, s.email || '')
          .input('address', sql.NVarChar, s.address || '')
          .input('status', sql.NVarChar, s.status || 'active')
          .query(`
            UPDATE suppliers
            SET code=@code, name=@name, contact_name=@contactName, phone=@phone, email=@email, address=@address, status=@status
            WHERE id=@id
          `);
      } else {
        await pool
          .request()
          .input('id', sql.NVarChar, id)
          .input('code', sql.NVarChar, s.code)
          .input('name', sql.NVarChar, s.name)
          .input('contactName', sql.NVarChar, s.contactName || '')
          .input('phone', sql.NVarChar, s.phone || '')
          .input('email', sql.NVarChar, s.email || '')
          .input('address', sql.NVarChar, s.address || '')
          .input('status', sql.NVarChar, s.status || 'active')
          .query(`
            INSERT INTO suppliers (id, code, name, contact_name, phone, email, address, status)
            VALUES (@id, @code, @name, @contactName, @phone, @email, @address, @status)
          `);
      }
      res.json({ ok: true, id });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.delete('/api/suppliers/:id', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      await pool.request().input('id', sql.NVarChar, req.params.id).query('DELETE FROM suppliers WHERE id = @id');
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Customers
  app.post('/api/customers', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const c = req.body;
      const id = c.id || `cus-${Date.now()}`;
      if (c.id) {
        await pool
          .request()
          .input('id', sql.NVarChar, id)
          .input('code', sql.NVarChar, c.code)
          .input('name', sql.NVarChar, c.name)
          .input('type', sql.NVarChar, c.type)
          .input('phone', sql.NVarChar, c.phone)
          .input('email', sql.NVarChar, c.email || '')
          .input('address', sql.NVarChar, c.address || '')
          .input('taxCode', sql.NVarChar, c.taxCode || '')
          .query(`
            UPDATE customers
            SET code=@code, name=@name, type=@type, phone=@phone, email=@email, address=@address, tax_code=@taxCode
            WHERE id=@id
          `);
      } else {
        await pool
          .request()
          .input('id', sql.NVarChar, id)
          .input('code', sql.NVarChar, c.code)
          .input('name', sql.NVarChar, c.name)
          .input('type', sql.NVarChar, c.type)
          .input('phone', sql.NVarChar, c.phone)
          .input('email', sql.NVarChar, c.email || '')
          .input('address', sql.NVarChar, c.address || '')
          .input('taxCode', sql.NVarChar, c.taxCode || '')
          .query(`
            INSERT INTO customers (id, code, name, type, phone, email, address, tax_code)
            VALUES (@id, @code, @name, @type, @phone, @email, @address, @taxCode)
          `);
      }
      res.json({ ok: true, id });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.delete('/api/customers/:id', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      await pool.request().input('id', sql.NVarChar, req.params.id).query('DELETE FROM customers WHERE id = @id');
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Stock In
  app.post('/api/stock-in', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    const tx = new sql.Transaction(pool);
    try {
      const r = req.body;
      const id = `pn-${Date.now()}`;
      await tx.begin();
      await new sql.Request(tx)
        .input('id', sql.NVarChar, id)
        .input('code', sql.NVarChar, r.code)
        .input('date', sql.Date, r.date)
        .input('supplierId', sql.NVarChar, r.supplierId)
        .input('staffId', sql.NVarChar, r.staffId)
        .input('staffName', sql.NVarChar, r.staffName)
        .input('note', sql.NVarChar, r.note || '')
        .input('totalQuantity', sql.Int, Number(r.totalQuantity || 0))
        .input('totalAmount', sql.BigInt, Number(r.totalAmount || 0))
        .query(`
          INSERT INTO stock_in_receipts (id, code, receipt_date, supplier_id, staff_id, staff_name, note, total_quantity, total_amount)
          VALUES (@id, @code, @date, @supplierId, @staffId, @staffName, @note, @totalQuantity, @totalAmount)
        `);

      for (const it of r.items) {
        await new sql.Request(tx)
          .input('receiptId', sql.NVarChar, id)
          .input('productId', sql.NVarChar, it.productId)
          .input('quantity', sql.Int, Number(it.quantity))
          .input('unitPrice', sql.BigInt, Number(it.unitPrice || 0))
          .query(`
            INSERT INTO stock_in_items (receipt_id, product_id, quantity, unit_price)
            VALUES (@receiptId, @productId, @quantity, @unitPrice)
          `);
        await new sql.Request(tx)
          .input('productId', sql.NVarChar, it.productId)
          .input('quantity', sql.Int, Number(it.quantity))
          .input('unitPrice', sql.BigInt, Number(it.unitPrice || 0))
          .query(`
            UPDATE products
            SET stock = stock + @quantity,
                cost_price = CASE WHEN @unitPrice > 0 THEN @unitPrice ELSE cost_price END
            WHERE id = @productId
          `);
      }

      await tx.commit();
      res.json({ ok: true, id });
    } catch (err) {
      await tx.rollback().catch(() => {});
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Stock Out
  app.post('/api/stock-out', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    const tx = new sql.Transaction(pool);
    try {
      const r = req.body;
      const id = `px-${Date.now()}`;
      await tx.begin();

      for (const it of r.items) {
        const prodRes = await new sql.Request(tx)
          .input('productId', sql.NVarChar, it.productId)
          .query('SELECT name, stock FROM products WHERE id = @productId');
        const prod = prodRes.recordset[0];
        if (!prod) {
          await tx.rollback();
          return res.status(400).json({ ok: false, error: 'Sản phẩm không tồn tại.' });
        }
        if (Number(prod.stock) < Number(it.quantity)) {
          await tx.rollback();
          return res.status(400).json({
            ok: false,
            error: `Sản phẩm "${prod.name}" chỉ còn ${prod.stock} trong kho, không đủ xuất ${it.quantity}.`,
          });
        }
      }

      await new sql.Request(tx)
        .input('id', sql.NVarChar, id)
        .input('code', sql.NVarChar, r.code)
        .input('date', sql.Date, r.date)
        .input('staffId', sql.NVarChar, r.staffId)
        .input('staffName', sql.NVarChar, r.staffName)
        .input('recipient', sql.NVarChar, r.recipient)
        .input('reason', sql.NVarChar, r.reason || '')
        .input('note', sql.NVarChar, r.note || '')
        .input('totalQuantity', sql.Int, Number(r.totalQuantity || 0))
        .input('totalAmount', sql.BigInt, Number(r.totalAmount || 0))
        .input('linkedOrderCode', sql.NVarChar, r.linkedOrderCode || null)
        .query(`
          INSERT INTO stock_out_receipts (id, code, receipt_date, staff_id, staff_name, recipient, reason, note, total_quantity, total_amount, linked_order_code)
          VALUES (@id, @code, @date, @staffId, @staffName, @recipient, @reason, @note, @totalQuantity, @totalAmount, @linkedOrderCode)
        `);

      for (const it of r.items) {
        await new sql.Request(tx)
          .input('receiptId', sql.NVarChar, id)
          .input('productId', sql.NVarChar, it.productId)
          .input('quantity', sql.Int, Number(it.quantity))
          .input('unitPrice', sql.BigInt, Number(it.unitPrice || 0))
          .query(`
            INSERT INTO stock_out_items (receipt_id, product_id, quantity, unit_price)
            VALUES (@receiptId, @productId, @quantity, @unitPrice)
          `);
        await new sql.Request(tx)
          .input('productId', sql.NVarChar, it.productId)
          .input('quantity', sql.Int, Number(it.quantity))
          .query('UPDATE products SET stock = stock - @quantity WHERE id = @productId');
      }

      await tx.commit();
      res.json({ ok: true, id });
    } catch (err) {
      await tx.rollback().catch(() => {});
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Stocktake
  app.post('/api/stocktakes', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    const tx = new sql.Transaction(pool);
    try {
      const st = req.body;
      const id = `kk-${Date.now()}`;
      await tx.begin();
      await new sql.Request(tx)
        .input('id', sql.NVarChar, id)
        .input('code', sql.NVarChar, st.code)
        .input('date', sql.Date, st.date)
        .input('staffId', sql.NVarChar, st.staffId)
        .input('staffName', sql.NVarChar, st.staffName)
        .input('reconciled', sql.Bit, st.reconciled ? 1 : 0)
        .input('note', sql.NVarChar, st.note || '')
        .query(`
          INSERT INTO stocktakes (id, code, stocktake_date, staff_id, staff_name, reconciled, note)
          VALUES (@id, @code, @date, @staffId, @staffName, @reconciled, @note)
        `);

      for (const ln of st.lines) {
        await new sql.Request(tx)
          .input('stocktakeId', sql.NVarChar, id)
          .input('productId', sql.NVarChar, ln.productId)
          .input('systemQty', sql.Int, Number(ln.systemQty))
          .input('actualQty', sql.Int, Number(ln.actualQty))
          .input('variance', sql.Int, Number(ln.variance))
          .input('note', sql.NVarChar, ln.note || '')
          .query(`
            INSERT INTO stocktake_lines (stocktake_id, product_id, system_qty, actual_qty, variance, note)
            VALUES (@stocktakeId, @productId, @systemQty, @actualQty, @variance, @note)
          `);
        if (st.reconciled) {
          await new sql.Request(tx)
            .input('productId', sql.NVarChar, ln.productId)
            .input('actualQty', sql.Int, Number(ln.actualQty))
            .query('UPDATE products SET stock = @actualQty WHERE id = @productId');
        }
      }

      await tx.commit();
      res.json({ ok: true, id });
    } catch (err) {
      await tx.rollback().catch(() => {});
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Orders
  app.post('/api/orders', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    const tx = new sql.Transaction(pool);
    try {
      const o = req.body;
      const id = `dh-${Date.now()}`;
      await tx.begin();

      if (o.status === 'completed') {
        for (const it of o.items) {
          const prodRes = await new sql.Request(tx)
            .input('productId', sql.NVarChar, it.productId)
            .query('SELECT name, stock FROM products WHERE id = @productId');
          const prod = prodRes.recordset[0];
          if (!prod || Number(prod.stock) < Number(it.quantity)) {
            await tx.rollback();
            return res.status(400).json({
              ok: false,
              error: `Sản phẩm "${prod?.name || it.productId}" không đủ tồn kho để hoàn thành đơn hàng.`,
            });
          }
        }
      }

      await new sql.Request(tx)
        .input('id', sql.NVarChar, id)
        .input('orderCode', sql.NVarChar, o.orderCode)
        .input('invoiceCode', sql.NVarChar, o.invoiceCode)
        .input('date', sql.Date, o.date)
        .input('customerId', sql.NVarChar, o.customerId)
        .input('staffId', sql.NVarChar, o.staffId)
        .input('staffName', sql.NVarChar, o.staffName)
        .input('paymentMethod', sql.NVarChar, o.paymentMethod)
        .input('vatRate', sql.Int, Number(o.vatRate || 0))
        .input('discount', sql.BigInt, Number(o.discount || 0))
        .input('status', sql.NVarChar, o.status)
        .input('note', sql.NVarChar, o.note || '')
        .input('subtotal', sql.BigInt, Number(o.subtotal || 0))
        .input('vatAmount', sql.BigInt, Number(o.vatAmount || 0))
        .input('totalAmount', sql.BigInt, Number(o.totalAmount || 0))
        .query(`
          INSERT INTO orders (id, order_code, invoice_code, order_date, customer_id, staff_id, staff_name, payment_method, vat_rate, discount, status, note, subtotal, vat_amount, total_amount)
          VALUES (@id, @orderCode, @invoiceCode, @date, @customerId, @staffId, @staffName, @paymentMethod, @vatRate, @discount, @status, @note, @subtotal, @vatAmount, @totalAmount)
        `);

      for (const it of o.items) {
        await new sql.Request(tx)
          .input('orderId', sql.NVarChar, id)
          .input('productId', sql.NVarChar, it.productId)
          .input('quantity', sql.Int, Number(it.quantity))
          .input('unitPrice', sql.BigInt, Number(it.unitPrice || 0))
          .query(`
            INSERT INTO order_items (order_id, product_id, quantity, unit_price)
            VALUES (@orderId, @productId, @quantity, @unitPrice)
          `);
      }

      if (o.status === 'completed') {
        const cusRes = await new sql.Request(tx).input('id', sql.NVarChar, o.customerId).query('SELECT name FROM customers WHERE id = @id');
        const outCodesRes = await new sql.Request(tx).query('SELECT code FROM stock_out_receipts');
        const pxCode = generateNextCode('PX', outCodesRes.recordset.map((r) => r.code));
        const pxId = `px-${Date.now()}`;
        const totalQty = o.items.reduce((acc: number, i: { quantity: number }) => acc + Number(i.quantity), 0);

        await new sql.Request(tx)
          .input('id', sql.NVarChar, pxId)
          .input('code', sql.NVarChar, pxCode)
          .input('date', sql.Date, o.date)
          .input('staffId', sql.NVarChar, o.staffId)
          .input('staffName', sql.NVarChar, o.staffName)
          .input('recipient', sql.NVarChar, cusRes.recordset[0]?.name || 'Khách hàng')
          .input('reason', sql.NVarChar, `Xuất bán theo đơn hàng ${o.orderCode}`)
          .input('note', sql.NVarChar, `Hóa đơn ${o.invoiceCode}`)
          .input('totalQuantity', sql.Int, totalQty)
          .input('totalAmount', sql.BigInt, Number(o.subtotal || 0))
          .input('linkedOrderCode', sql.NVarChar, o.orderCode)
          .query(`
            INSERT INTO stock_out_receipts (id, code, receipt_date, staff_id, staff_name, recipient, reason, note, total_quantity, total_amount, linked_order_code)
            VALUES (@id, @code, @date, @staffId, @staffName, @recipient, @reason, @note, @totalQuantity, @totalAmount, @linkedOrderCode)
          `);

        for (const it of o.items) {
          await new sql.Request(tx)
            .input('receiptId', sql.NVarChar, pxId)
            .input('productId', sql.NVarChar, it.productId)
            .input('quantity', sql.Int, Number(it.quantity))
            .input('unitPrice', sql.BigInt, Number(it.unitPrice || 0))
            .query(`
              INSERT INTO stock_out_items (receipt_id, product_id, quantity, unit_price)
              VALUES (@receiptId, @productId, @quantity, @unitPrice)
            `);
          await new sql.Request(tx)
            .input('productId', sql.NVarChar, it.productId)
            .input('quantity', sql.Int, Number(it.quantity))
            .query('UPDATE products SET stock = stock - @quantity WHERE id = @productId');
        }
      }

      await tx.commit();
      res.json({ ok: true, id });
    } catch (err) {
      await tx.rollback().catch(() => {});
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.patch('/api/orders/:id/status', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    const tx = new sql.Transaction(pool);
    try {
      const { nextStatus, actorId, actorName } = req.body;
      await tx.begin();
      const ordRes = await new sql.Request(tx)
        .input('id', sql.NVarChar, req.params.id)
        .query('SELECT *, CONVERT(VARCHAR(10), order_date, 23) AS iso_date FROM orders WHERE id = @id');
      const order = ordRes.recordset[0];
      if (!order) {
        await tx.rollback();
        return res.status(404).json({ ok: false, error: 'Đơn hàng không tồn tại.' });
      }

      if (nextStatus === 'completed' && order.status !== 'completed') {
        const itemsRes = await new sql.Request(tx).input('orderId', sql.NVarChar, order.id).query('SELECT * FROM order_items WHERE order_id = @orderId');
        for (const it of itemsRes.recordset) {
          const prodRes = await new sql.Request(tx).input('id', sql.NVarChar, it.product_id).query('SELECT name, stock FROM products WHERE id = @id');
          const prod = prodRes.recordset[0];
          if (!prod || Number(prod.stock) < Number(it.quantity)) {
            await tx.rollback();
            return res.status(400).json({ ok: false, error: `Sản phẩm "${prod?.name}" không đủ tồn kho để hoàn thành đơn.` });
          }
        }

        const cusRes = await new sql.Request(tx).input('id', sql.NVarChar, order.customer_id).query('SELECT name FROM customers WHERE id = @id');
        const outCodesRes = await new sql.Request(tx).query('SELECT code FROM stock_out_receipts');
        const pxCode = generateNextCode('PX', outCodesRes.recordset.map((r) => r.code));
        const pxId = `px-${Date.now()}`;
        const totalQty = itemsRes.recordset.reduce((acc, i) => acc + Number(i.quantity), 0);

        await new sql.Request(tx)
          .input('id', sql.NVarChar, pxId)
          .input('code', sql.NVarChar, pxCode)
          .input('date', sql.Date, order.iso_date)
          .input('staffId', sql.NVarChar, actorId || order.staff_id)
          .input('staffName', sql.NVarChar, actorName || order.staff_name)
          .input('recipient', sql.NVarChar, cusRes.recordset[0]?.name || 'Khách hàng')
          .input('reason', sql.NVarChar, `Xuất bán theo đơn hàng ${order.order_code}`)
          .input('note', sql.NVarChar, `Hóa đơn ${order.invoice_code}`)
          .input('totalQuantity', sql.Int, totalQty)
          .input('totalAmount', sql.BigInt, Number(order.subtotal || 0))
          .input('linkedOrderCode', sql.NVarChar, order.order_code)
          .query(`
            INSERT INTO stock_out_receipts (id, code, receipt_date, staff_id, staff_name, recipient, reason, note, total_quantity, total_amount, linked_order_code)
            VALUES (@id, @code, @date, @staffId, @staffName, @recipient, @reason, @note, @totalQuantity, @totalAmount, @linkedOrderCode)
          `);

        for (const it of itemsRes.recordset) {
          await new sql.Request(tx)
            .input('receiptId', sql.NVarChar, pxId)
            .input('productId', sql.NVarChar, it.product_id)
            .input('quantity', sql.Int, Number(it.quantity))
            .input('unitPrice', sql.BigInt, Number(it.unit_price))
            .query(`
              INSERT INTO stock_out_items (receipt_id, product_id, quantity, unit_price)
              VALUES (@receiptId, @productId, @quantity, @unitPrice)
            `);
          await new sql.Request(tx)
            .input('productId', sql.NVarChar, it.product_id)
            .input('quantity', sql.Int, Number(it.quantity))
            .query('UPDATE products SET stock = stock - @quantity WHERE id = @productId');
        }
      }

      await new sql.Request(tx)
        .input('id', sql.NVarChar, order.id)
        .input('status', sql.NVarChar, nextStatus)
        .query('UPDATE orders SET status = @status WHERE id = @id');

      await tx.commit();
      res.json({ ok: true });
    } catch (err) {
      await tx.rollback().catch(() => {});
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  // Employees
  app.post('/api/employees', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const { emp, actorId } = req.body;
      if (emp.id) {
        const existingRes = await pool.request().input('id', sql.NVarChar, emp.id).query('SELECT * FROM employees WHERE id = @id');
        const existing = existingRes.recordset[0];
        if (existing && actorId === emp.id && existing.role === 'Quản trị viên' && emp.role !== 'Quản trị viên') {
          return res.status(400).json({ ok: false, error: 'Quản trị viên không thể tự đổi vai trò của mình sang vai trò khác.' });
        }
        const finalRole = existing && actorId === emp.id && existing.role === 'Quản trị viên' ? 'Quản trị viên' : emp.role;
        const finalPerms = finalRole === 'Quản trị viên' ? ALL_PERMISSION_KEYS : emp.permissions;
        const nextHash = emp.password ? await bcrypt.hash(String(emp.password), 10) : existing.password_hash;

        await pool
          .request()
          .input('id', sql.NVarChar, emp.id)
          .input('code', sql.NVarChar, emp.code)
          .input('fullName', sql.NVarChar, emp.fullName)
          .input('username', sql.NVarChar, emp.username)
          .input('passwordHash', sql.NVarChar, nextHash)
          .input('phone', sql.NVarChar, emp.phone || '')
          .input('email', sql.NVarChar, emp.email || '')
          .input('role', sql.NVarChar, finalRole)
          .input('status', sql.NVarChar, emp.status || 'active')
          .input('avatarUrl', sql.NVarChar, emp.avatarUrl ?? existing.avatar_url ?? '')
          .input('permissionsJson', sql.NVarChar, JSON.stringify(finalPerms))
          .query(`
            UPDATE employees
            SET code=@code, full_name=@fullName, username=@username, password_hash=@passwordHash,
                phone=@phone, email=@email, role=@role, status=@status, avatar_url=@avatarUrl, permissions_json=@permissionsJson
            WHERE id=@id
          `);
        res.json({ ok: true, id: emp.id });
      } else {
        const id = `emp-${Date.now()}`;
        const hash = await bcrypt.hash(String(emp.password || '123'), 10);
        const finalPerms = emp.role === 'Quản trị viên' ? ALL_PERMISSION_KEYS : emp.permissions;
        await pool
          .request()
          .input('id', sql.NVarChar, id)
          .input('code', sql.NVarChar, emp.code)
          .input('fullName', sql.NVarChar, emp.fullName)
          .input('username', sql.NVarChar, emp.username)
          .input('passwordHash', sql.NVarChar, hash)
          .input('phone', sql.NVarChar, emp.phone || '')
          .input('email', sql.NVarChar, emp.email || '')
          .input('role', sql.NVarChar, emp.role)
          .input('status', sql.NVarChar, emp.status || 'active')
          .input('avatarUrl', sql.NVarChar, emp.avatarUrl || '')
          .input('permissionsJson', sql.NVarChar, JSON.stringify(finalPerms))
          .query(`
            INSERT INTO employees (id, code, full_name, username, password_hash, phone, email, role, status, avatar_url, permissions_json)
            VALUES (@id, @code, @fullName, @username, @passwordHash, @phone, @email, @role, @status, @avatarUrl, @permissionsJson)
          `);
        res.json({ ok: true, id });
      }
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.patch('/api/employees/:id/permissions', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      await pool
        .request()
        .input('id', sql.NVarChar, req.params.id)
        .input('permissionsJson', sql.NVarChar, JSON.stringify(req.body.permissions || []))
        .query('UPDATE employees SET permissions_json = @permissionsJson WHERE id = @id');
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.patch('/api/employees/:id/lock', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      await pool
        .request()
        .input('id', sql.NVarChar, req.params.id)
        .query(`UPDATE employees SET status = CASE WHEN status = 'active' THEN 'locked' ELSE 'active' END WHERE id = @id`);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.delete('/api/employees/:id', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      await pool.request().input('id', sql.NVarChar, req.params.id).query('DELETE FROM employees WHERE id = @id');
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.put('/api/settings', async (req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      const s = req.body;
      await pool
        .request()
        .input('companyName', sql.NVarChar, s.companyName)
        .input('shortName', sql.NVarChar, s.shortName)
        .input('taxCode', sql.NVarChar, s.taxCode || '')
        .input('phone', sql.NVarChar, s.phone || '')
        .input('email', sql.NVarChar, s.email || '')
        .input('address', sql.NVarChar, s.address || '')
        .input('defaultMinStock', sql.Int, Number(s.defaultMinStock || 10))
        .input('vatDefault', sql.Int, Number(s.vatDefault || 10))
        .query(`
          UPDATE company_settings
          SET company_name=@companyName, short_name=@shortName, tax_code=@taxCode,
              phone=@phone, email=@email, address=@address,
              default_min_stock=@defaultMinStock, vat_default=@vatDefault
          WHERE id = 1
        `);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: formatSqlError(err) });
    }
  });

  app.post('/api/reset-demo', async (_req, res) => {
    const pool = await requirePool(res);
    if (!pool) return;
    try {
      await seedInitialData(pool, true);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatSqlError(err) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server dang chay tai http://localhost:${port}`);
  });
}

startServer();
