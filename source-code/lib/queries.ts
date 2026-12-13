export interface SqlQueryItem {
  id: number;
  name: string;
  purpose: string;
  technique: string;
  sql: string;
}

export const ANALYTICAL_QUERIES: SqlQueryItem[] = [
  {
    id: 1,
    name: 'En Çok Ciro Getiren İlk 10 Ürün',
    purpose: 'İptal edilmemiş siparişlerde en yüksek gelir sağlayan ilk 10 ürünü listeler.',
    technique: '3+ Tablo INNER JOIN, GROUP BY, SUM, ORDER BY',
    sql: `SELECT p.product_id, p.product_name, c.category_name,
       SUM(oi.quantity) AS total_units_sold,
       SUM(oi.quantity * oi.unit_price) AS total_revenue
FROM order_items oi
INNER JOIN products p ON oi.product_id = p.product_id
INNER JOIN categories c ON p.category_id = c.category_id
INNER JOIN orders o ON oi.order_id = o.order_id
WHERE o.status <> 'İptal Edildi'
GROUP BY p.product_id, p.product_name, c.category_name
ORDER BY total_revenue DESC
LIMIT 10;`,
  },
  {
    id: 2,
    name: 'Hiç Sipariş Vermemiş Müşteriler',
    purpose: 'Sisteme kayıtlı olup henüz hiç alışveriş yapmamış pasif müşterileri tespit eder.',
    technique: 'LEFT JOIN, WHERE IS NULL',
    sql: `SELECT u.user_id, u.full_name, u.email, u.created_at
FROM users u
LEFT JOIN orders o ON u.user_id = o.user_id
WHERE o.order_id IS NULL AND u.role = 'customer'
ORDER BY u.created_at DESC;`,
  },
  {
    id: 3,
    name: 'Hiç Satılmamış Ürünler ve Stok Maliyeti',
    purpose: 'Stokta bekleyen ama hiç satılmamış ürünleri ve bağlanan sermayeyi hesaplar.',
    technique: 'LEFT JOIN, INNER JOIN, WHERE IS NULL',
    sql: `SELECT p.product_id, p.product_name, c.category_name, p.price, p.stock_quantity,
       (p.price * p.stock_quantity) AS tied_up_capital
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
LEFT JOIN order_items oi ON p.product_id = oi.product_id
WHERE oi.order_item_id IS NULL
ORDER BY tied_up_capital DESC;`,
  },
  {
    id: 4,
    name: 'Genel Ortalama Fiyatın Üzerindeki Ürünler',
    purpose: 'Katalog ortalamasından daha yüksek fiyatlı premium ürünleri listeler.',
    technique: 'Subquery, AVG, ORDER BY',
    sql: `SELECT product_id, product_name, price,
       ROUND((SELECT AVG(price) FROM products), 2) AS overall_avg_price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price DESC;`,
  },
  {
    id: 5,
    name: 'Kendi Kategorisinin Ortalamasını Aşan Ürünler',
    purpose: 'Her ürünü kendi kategorisinin ortalama fiyatıyla kıyaslar.',
    technique: 'Correlated Subquery, INNER JOIN, AVG',
    sql: `SELECT p.product_id, p.product_name, c.category_name, p.price,
       ROUND((SELECT AVG(p2.price) FROM products p2 WHERE p2.category_id = p.category_id), 2) AS category_avg_price
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
WHERE p.price > (SELECT AVG(p2.price) FROM products p2 WHERE p2.category_id = p.category_id)
ORDER BY c.category_name, p.price DESC;`,
  },
  {
    id: 6,
    name: 'Her Kategorinin En Pahalı Ürünü',
    purpose: 'Kategori bazında en yüksek fiyatlı amiral gemisi ürünleri bulur.',
    technique: 'Correlated Subquery, MAX',
    sql: `SELECT c.category_name, p.product_name, p.price
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
WHERE p.price = (SELECT MAX(p2.price) FROM products p2 WHERE p2.category_id = p.category_id)
ORDER BY p.price DESC;`,
  },
  {
    id: 7,
    name: 'Kategori Bazlı Satış Performansı (Min. 50 Adet)',
    purpose: 'En az 50 adet satılan kategorilerin ciro, min/max ve ortalama fiyat analizini verir.',
    technique: '3+ Tablo JOIN, GROUP BY, HAVING, MIN/MAX/AVG',
    sql: `SELECT c.category_name,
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
ORDER BY total_revenue DESC;`,
  },
  {
    id: 8,
    name: 'Müşteri Harcama Segmentasyonu',
    purpose: 'Müşterileri toplam harcamalarına göre VIP, Sadık, Standart ve Pasif olarak sınıflandırır.',
    technique: 'VIEW (vw_customer_summary), CASE WHEN',
    sql: `SELECT user_id, full_name, total_orders, total_spent,
       CASE
           WHEN total_spent >= 50000 THEN 'VIP Müşteri'
           WHEN total_spent >= 20000 THEN 'Sadık Müşteri'
           WHEN total_spent > 0 THEN 'Standart Müşteri'
           ELSE 'Pasif Müşteri'
       END AS customer_segment
FROM vw_customer_summary
ORDER BY total_spent DESC;`,
  },
  {
    id: 9,
    name: 'Şehir Bazlı Sipariş Yoğunluğu ve Sepet Ortalaması',
    purpose: 'En az 10 tamamlanmış siparişe sahip şehirlerin bölgesel performansını ölçer.',
    technique: '3+ Tablo JOIN, IN, GROUP BY, HAVING',
    sql: `SELECT a.city,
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
ORDER BY city_revenue DESC;`,
  },
  {
    id: 10,
    name: 'Aylık Ciro ve Büyüme (%) Oranı',
    purpose: 'Her ayın cirosunu bir önceki ayla karşılaştırarak büyüme yüzdesini hesaplar.',
    technique: 'VIEW (vw_monthly_sales), Window Function LAG, CASE WHEN',
    sql: `SELECT sales_month, order_count, monthly_revenue,
       LAG(monthly_revenue) OVER (ORDER BY sales_month) AS prev_month_revenue,
       CASE
           WHEN LAG(monthly_revenue) OVER (ORDER BY sales_month) IS NULL THEN 0
           ELSE ROUND(
               ((monthly_revenue - LAG(monthly_revenue) OVER (ORDER BY sales_month))
               / NULLIF(LAG(monthly_revenue) OVER (ORDER BY sales_month), 0)) * 100, 2
           )
       END AS growth_rate_percent
FROM vw_monthly_sales
ORDER BY sales_month;`,
  },
  {
    id: 11,
    name: 'Kritik Stok Analizi ve Tedarikçi Listesi',
    purpose: 'Stoğu 25 ve altında olan veya adında Pro geçen ürünleri tedarikçi bilgileriyle listeler.',
    technique: 'LIKE, BETWEEN, CASE WHEN, INNER JOIN',
    sql: `SELECT p.product_name, p.sku, p.stock_quantity, s.company_name, s.contact_email,
       CASE
           WHEN p.stock_quantity = 0 THEN 'Tükendi'
           WHEN p.stock_quantity BETWEEN 1 AND 20 THEN 'Kritik Stok'
           WHEN p.stock_quantity BETWEEN 21 AND 50 THEN 'Orta Stok'
           ELSE 'Yeterli Stok'
       END AS stock_status
FROM products p
INNER JOIN suppliers s ON p.supplier_id = s.supplier_id
WHERE p.product_name LIKE '%Pro%' OR p.stock_quantity BETWEEN 0 AND 25
ORDER BY p.stock_quantity ASC;`,
  },
  {
    id: 12,
    name: 'Yüksek Puanlı Yıldız Ürünler (4.0+ Puan)',
    purpose: 'En az 3 yorum almış ve ortalama puanı 4.0 ve üzeri olan ürünleri listeler.',
    technique: 'LEFT JOIN, GROUP BY, HAVING, DISTINCT, AVG',
    sql: `SELECT p.product_id, p.product_name, c.category_name,
       COUNT(DISTINCT r.review_id) AS review_count,
       ROUND(AVG(r.rating), 2) AS avg_rating
FROM products p
INNER JOIN categories c ON p.category_id = c.category_id
LEFT JOIN reviews r ON p.product_id = r.product_id
GROUP BY p.product_id, p.product_name, c.category_name
HAVING COUNT(r.review_id) >= 3 AND AVG(r.rating) >= 4.0
ORDER BY avg_rating DESC, review_count DESC;`,
  },
];