-- ============================================================================
-- VERİTABANI YÖNETİM SİSTEMLERİ DÖNEM PROJESİ
-- Konu: E-Ticaret Analiz Platformu
-- Bölüm 1: Veritabanı Şeması ve Tablo Oluşturma (DDL - 3NF)
-- ============================================================================

-- 1. KULLANICILAR TABLOSU
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. KULLANICI PROFİLLERİ TABLOSU (users ile 1-1 ilişki: user_id UNIQUE)
CREATE TABLE user_profiles (
    profile_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    phone VARCHAR(20) UNIQUE,
    birth_date DATE CHECK (birth_date < CURRENT_DATE),
    gender VARCHAR(15) CHECK (gender IN ('Kadın', 'Erkek', 'Belirtilmedi')),
    loyalty_points INT NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0)
);

-- 3. ADRESLER TABLOSU (users ile 1-N ilişki)
CREATE TABLE addresses (
    address_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(50) NOT NULL DEFAULT 'Ev',
    city VARCHAR(60) NOT NULL,
    district VARCHAR(60) NOT NULL,
    full_address TEXT NOT NULL,
    postal_code VARCHAR(10)
);

-- 4. KATEGORİLER TABLOSU
CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(80) NOT NULL UNIQUE,
    description TEXT
);

-- 5. TEDARİKÇİLER TABLOSU
CREATE TABLE suppliers (
    supplier_id SERIAL PRIMARY KEY,
    company_name VARCHAR(120) NOT NULL UNIQUE,
    contact_email VARCHAR(150) NOT NULL UNIQUE,
    country VARCHAR(60) NOT NULL DEFAULT 'Türkiye'
);

-- 6. ÜRÜNLER TABLOSU (categories ve suppliers ile 1-N ilişki)
CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    category_id INT NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
    supplier_id INT NOT NULL REFERENCES suppliers(supplier_id) ON DELETE RESTRICT,
    product_name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) NOT NULL UNIQUE,
    price NUMERIC(10, 2) NOT NULL CHECK (price > 0),
    stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. KUPONLAR TABLOSU
CREATE TABLE coupons (
    coupon_id SERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    discount_percent NUMERIC(5, 2) NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 90),
    min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
    valid_until DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 8. SİPARİŞLER TABLOSU (users, addresses ve coupons ile 1-N ilişki)
CREATE TABLE orders (
    order_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    address_id INT NOT NULL REFERENCES addresses(address_id) ON DELETE RESTRICT,
    coupon_id INT REFERENCES coupons(coupon_id) ON DELETE SET NULL,
    order_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(25) NOT NULL DEFAULT 'Hazırlanıyor'
        CHECK (status IN ('Hazırlanıyor', 'Kargoda', 'Teslim Edildi', 'İptal Edildi')),
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0)
);

-- 9. SİPARİŞ KALEMLERİ TABLOSU (orders ve products arasında N-N ilişki)
CREATE TABLE order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0),
    UNIQUE (order_id, product_id) -- Aynı siparişte aynı ürün tek satırda tutulur
);

-- 10. ÖDEMELER TABLOSU (orders ile 1-1 veya 1-N ilişki)
CREATE TABLE payments (
    payment_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    payment_method VARCHAR(30) NOT NULL
        CHECK (payment_method IN ('Kredi Kartı', 'Banka Kartı', 'Havale/EFT', 'Kapıda Ödeme')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'Tamamlandı'
        CHECK (payment_status IN ('Beklemede', 'Tamamlandı', 'Başarısız', 'İade Edildi')),
    paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 11. ÜRÜN YORUMLARI TABLOSU (users ve products ile 1-N ilişki)
CREATE TABLE reviews (
    review_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, product_id) -- Bir kullanıcı bir ürüne en fazla 1 yorum yapabilir
);
-- ============================================================================
-- BÖLÜM 2: VIEW (GÖRÜNÜM) TANIMLARI
-- ============================================================================

-- VIEW 1: Ürünlerin kategori ve tedarikçi bilgileriyle özet görünümü
CREATE OR REPLACE VIEW vw_product_catalog AS
SELECT 
    p.product_id, p.product_name, p.sku, p.price, p.stock_quantity,
    c.category_name, s.company_name AS supplier_name, s.country
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
INNER JOIN suppliers s ON p.supplier_id = s.supplier_id;

-- VIEW 2: Müşteri bazlı toplam sipariş ve harcama özeti
CREATE OR REPLACE VIEW vw_customer_summary AS
SELECT 
    u.user_id, u.full_name, u.email,
    COUNT(o.order_id) AS total_orders,
    COALESCE(SUM(o.total_amount), 0) AS total_spent
FROM users u
LEFT JOIN orders o ON u.user_id = o.user_id AND o.status <> 'İptal Edildi'
GROUP BY u.user_id, u.full_name, u.email;

-- VIEW 3: Aylık satış ve ciro performansı görünümü
CREATE OR REPLACE VIEW vw_monthly_sales AS
SELECT 
    TO_CHAR(order_date, 'YYYY-MM') AS sales_month,
    COUNT(order_id) AS order_count,
    SUM(total_amount) AS monthly_revenue,
    ROUND(AVG(total_amount), 2) AS avg_order_value
FROM orders
WHERE status <> 'İptal Edildi'
GROUP BY TO_CHAR(order_date, 'YYYY-MM')
ORDER BY sales_month;


-- ============================================================================
-- BÖLÜM 3: TEMEL CRUD İŞLEMLERİ 
-- Not: Mevcut verileri bozmamak için test kayıtları eklenip güncellenir ve silinir.
-- ============================================================================

-- 5 INSERT ÖRNEĞİ
-- 1. Yeni kategori ekleme
INSERT INTO categories (category_name, description) VALUES ('Test Kategorisi', 'Geçici test kategorisi');
-- 2. Yeni tedarikçi ekleme
INSERT INTO suppliers (company_name, contact_email, country) VALUES ('Test Tedarik A.Ş.', 'test@tedarik.com', 'Türkiye');
-- 3. Yeni kupon ekleme
INSERT INTO coupons (code, discount_percent, min_order_amount, valid_until) VALUES ('TEST15', 15.00, 300.00, '2027-12-31');
-- 4. Yeni kullanıcı ekleme
INSERT INTO users (full_name, email, password_hash, role) VALUES ('Test Müşteri', 'test.musteri@example.com', 'hash123', 'customer');
-- 5. Yeni ürün ekleme
INSERT INTO products (category_id, supplier_id, product_name, sku, price, stock_quantity)
VALUES (
    (SELECT category_id FROM categories WHERE category_name = 'Test Kategorisi'),
    (SELECT supplier_id FROM suppliers WHERE company_name = 'Test Tedarik A.Ş.'),
    'Test Akıllı Bileklik', 'SKU-TEST-999', 1499.90, 50
);

-- 5 UPDATE ÖRNEĞİ
-- 1. Test ürününün fiyatını %10 artırma
UPDATE products SET price = ROUND(price * 1.10, 2) WHERE sku = 'SKU-TEST-999';
-- 2. Test ürününün stoğunu güncelleme
UPDATE products SET stock_quantity = stock_quantity - 5 WHERE sku = 'SKU-TEST-999';
-- 3. Test kuponunun indirim oranını güncelleme
UPDATE coupons SET discount_percent = 20.00 WHERE code = 'TEST15';
-- 4. Test kullanıcısının adını güncelleme
UPDATE users SET full_name = 'Test Müşteri Güncel' WHERE email = 'test.musteri@example.com';
-- 5. Test tedarikçisinin ülkesini güncelleme
UPDATE suppliers SET country = 'Almanya' WHERE company_name = 'Test Tedarik A.Ş.';

-- 5 DELETE ÖRNEĞİ
-- 1. Test ürününü silme
DELETE FROM products WHERE sku = 'SKU-TEST-999';
-- 2. Test kuponunu silme
DELETE FROM coupons WHERE code = 'TEST15';
-- 3. Test kullanıcısını silme
DELETE FROM users WHERE email = 'test.musteri@example.com';
-- 4. Test tedarikçisini silme
DELETE FROM suppliers WHERE company_name = 'Test Tedarik A.Ş.';
-- 5. Test kategorisini silme
DELETE FROM categories WHERE category_name = 'Test Kategorisi';


-- ============================================================================
-- BÖLÜM 4: 12 İLERİ DÜZEY ANALİZ SORGUSU (Tüm JOIN, Subquery, CASE, HAVING kotası)
-- ============================================================================

-- SORGU 1: En çok ciro getiren ilk 10 ürün (3+ Tablo INNER JOIN, GROUP BY, SUM, ORDER BY)
SELECT 
    p.product_id, p.product_name, c.category_name,
    SUM(oi.quantity) AS total_units_sold,
    SUM(oi.quantity * oi.unit_price) AS total_revenue
FROM order_items oi
INNER JOIN products p ON oi.product_id = p.product_id
INNER JOIN categories c ON p.category_id = c.category_id
INNER JOIN orders o ON oi.order_id = o.order_id
WHERE o.status <> 'İptal Edildi'
GROUP BY p.product_id, p.product_name, c.category_name
ORDER BY total_revenue DESC
LIMIT 10;

-- SORGU 2: Hiç sipariş vermemiş müşteriler (LEFT JOIN, WHERE IS NULL)
SELECT 
    u.user_id, u.full_name, u.email, u.created_at
FROM users u
LEFT JOIN orders o ON u.user_id = o.user_id
WHERE o.order_id IS NULL AND u.role = 'customer'
ORDER BY u.created_at DESC;

-- SORGU 3: Hiç satılmamış ürünler ve stok maliyetleri (LEFT JOIN, INNER JOIN, WHERE IS NULL)
SELECT 
    p.product_id, p.product_name, c.category_name, p.price, p.stock_quantity,
    (p.price * p.stock_quantity) AS tied_up_capital
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
LEFT JOIN order_items oi ON p.product_id = oi.product_id
WHERE oi.order_item_id IS NULL
ORDER BY tied_up_capital DESC;

-- SORGU 4: Genel ortalama fiyatın üzerindeki ürünler (Subquery, AVG, ORDER BY)
SELECT 
    product_id, product_name, price,
    ROUND((SELECT AVG(price) FROM products), 2) AS overall_avg_price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price DESC;

-- SORGU 5: Kendi kategorisinin ortalama fiyatından daha pahalı ürünler (Correlated Subquery #1)
SELECT 
    p.product_id, p.product_name, c.category_name, p.price,
    ROUND((SELECT AVG(p2.price) FROM products p2 WHERE p2.category_id = p.category_id), 2) AS category_avg_price
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
WHERE p.price > (
    SELECT AVG(p2.price) FROM products p2 WHERE p2.category_id = p.category_id
)
ORDER BY c.category_name, p.price DESC;

-- SORGU 6: Her kategorinin en pahalı ürünü (Correlated Subquery #2, MAX)
SELECT 
    c.category_name, p.product_name, p.price
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
WHERE p.price = (
    SELECT MAX(p2.price) FROM products p2 WHERE p2.category_id = p.category_id
)
ORDER BY p.price DESC;

-- SORGU 7: Kategori bazlı satış performansı ve en az 50 adet satan kategoriler (3+ Tablo JOIN, GROUP BY, HAVING, MIN, MAX, AVG)
SELECT 
    c.category_name,
    COUNT(DISTINCT oi.order_id) AS order_count,
    SUM(oi.quantity) AS total_quantity,
    SUM(oi.quantity * oi.unit_price) AS total_revenue,
    MIN(oi.unit_price) AS min_sold_price,
    MAX(oi.unit_price) AS max_sold_price,
    ROUND(AVG(oi.unit_price), 2) AS avg_sold_price
FROM categories c
INNER JOIN products p ON c.category_id = p.category_id
INNER JOIN order_items oi ON p.product_id = oi.product_id
INNER JOIN orders o ON oi.order_id = o.order_id
WHERE o.status <> 'İptal Edildi'
GROUP BY c.category_name
HAVING SUM(oi.quantity) >= 50
ORDER BY total_revenue DESC;

-- SORGU 8: Müşteri harcama segmentasyonu (CASE WHEN #1, Subquery, GROUP BY)
SELECT 
    user_id, full_name, total_orders, total_spent,
    CASE 
        WHEN total_spent >= 50000 THEN 'VIP Müşteri'
        WHEN total_spent >= 20000 THEN 'Sadık Müşteri'
        WHEN total_spent > 0 THEN 'Standart Müşteri'
        ELSE 'Pasif Müşteri'
    END AS customer_segment
FROM vw_customer_summary
ORDER BY total_spent DESC;

-- SORGU 9: Şehir bazlı sipariş yoğunluğu ve ortalama sepet tutarı (3+ Tablo JOIN, IN, GROUP BY, HAVING)
SELECT 
    a.city,
    COUNT(DISTINCT o.order_id) AS total_orders,
    COUNT(DISTINCT o.user_id) AS unique_customers,
    SUM(o.total_amount) AS city_revenue,
    ROUND(AVG(o.total_amount), 2) AS avg_basket
FROM orders o
INNER JOIN addresses a ON o.address_id = a.address_id
INNER JOIN payments pay ON o.order_id = pay.order_id
WHERE o.status IN ('Teslim Edildi', 'Kargoda', 'Hazırlanıyor')
  AND pay.payment_status = 'Tamamlandı'
GROUP BY a.city
HAVING COUNT(DISTINCT o.order_id) >= 10
ORDER BY city_revenue DESC;

-- SORGU 10: Aylık ciro ve bir önceki aya göre büyüme (%) oranı (Window Function LAG, CASE WHEN #2)
SELECT 
    sales_month,
    order_count,
    monthly_revenue,
    LAG(monthly_revenue) OVER (ORDER BY sales_month) AS prev_month_revenue,
    CASE 
        WHEN LAG(monthly_revenue) OVER (ORDER BY sales_month) IS NULL THEN 0
        ELSE ROUND(
            ((monthly_revenue - LAG(monthly_revenue) OVER (ORDER BY sales_month)) 
            / NULLIF(LAG(monthly_revenue) OVER (ORDER BY sales_month), 0)) * 100, 2
        )
    END AS growth_rate_percent
FROM vw_monthly_sales
ORDER BY sales_month;

-- SORGU 11: Kritik stok analizi ve tedarikçi iletişim listesi (LIKE, BETWEEN, CASE WHEN #3, INNER JOIN)
SELECT 
    p.product_name, p.sku, p.stock_quantity, s.company_name, s.contact_email,
    CASE 
        WHEN p.stock_quantity = 0 THEN 'Tükendi'
        WHEN p.stock_quantity BETWEEN 1 AND 20 THEN 'Kritik Stok'
        WHEN p.stock_quantity BETWEEN 21 AND 50 THEN 'Orta Stok'
        ELSE 'Yeterli Stok'
    END AS stock_status
FROM products p
INNER JOIN suppliers s ON p.supplier_id = s.supplier_id
WHERE p.product_name LIKE '%Pro%' OR p.stock_quantity BETWEEN 0 AND 25
ORDER BY p.stock_quantity ASC;

-- SORGU 12: Yorum puanı ortalaması 4.0 üstü olup en az 3 yorum alan yıldız ürünler (LEFT JOIN, GROUP BY, HAVING, DISTINCT)
SELECT 
    p.product_id, p.product_name, c.category_name,
    COUNT(DISTINCT r.review_id) AS review_count,
    ROUND(AVG(r.rating), 2) AS avg_rating
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
LEFT JOIN reviews r ON p.product_id = r.product_id
GROUP BY p.product_id, p.product_name, c.category_name
HAVING COUNT(r.review_id) >= 3 AND AVG(r.rating) >= 4.0
ORDER BY avg_rating DESC, review_count DESC;