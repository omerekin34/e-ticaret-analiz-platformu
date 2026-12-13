import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function GET() {
  try {
    const [kpiRes, monthlyRes, categoryRes, cityRes, paymentRes, statusRes] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status <> 'İptal Edildi') AS total_revenue,
          (SELECT COUNT(*) FROM orders WHERE status <> 'İptal Edildi') AS total_orders,
          (SELECT COUNT(*) FROM users WHERE role = 'customer') AS total_customers,
          (SELECT COUNT(*) FROM products) AS total_products,
          (SELECT COALESCE(ROUND(AVG(total_amount), 2), 0) FROM orders WHERE status <> 'İptal Edildi') AS avg_order_value
      `),
      pool.query(`SELECT sales_month, order_count::int, monthly_revenue::float FROM vw_monthly_sales`),
      pool.query(`
        SELECT c.category_name AS name, SUM(oi.quantity * oi.unit_price)::float AS revenue, SUM(oi.quantity)::int AS units
        FROM categories c
        JOIN products p ON c.category_id = p.category_id
        JOIN order_items oi ON p.product_id = oi.product_id
        JOIN orders o ON oi.order_id = o.order_id
        WHERE o.status <> 'İptal Edildi'
        GROUP BY c.category_name
        ORDER BY revenue DESC
      `),
      pool.query(`
        SELECT a.city AS name, SUM(o.total_amount)::float AS revenue, COUNT(o.order_id)::int AS orders
        FROM orders o
        JOIN addresses a ON o.address_id = a.address_id
        WHERE o.status <> 'İptal Edildi'
        GROUP BY a.city
        ORDER BY revenue DESC
        LIMIT 8
      `),
      pool.query(`
        SELECT payment_method AS name, COUNT(*)::int AS count, SUM(amount)::float AS total
        FROM payments
        WHERE payment_status = 'Tamamlandı'
        GROUP BY payment_method
      `),
      pool.query(`
        SELECT status AS name, COUNT(*)::int AS count
        FROM orders
        GROUP BY status
      `),
    ]);

    return NextResponse.json({
      kpis: kpiRes.rows[0],
      monthlySales: monthlyRes.rows,
      categorySales: categoryRes.rows,
      citySales: cityRes.rows,
      paymentMethods: paymentRes.rows,
      orderStatuses: statusRes.rows,
    });
  } catch (error) {
    console.error('Dashboard API hatası:', error);
    return NextResponse.json({ error: 'Veritabanı verileri alınamadı' }, { status: 500 });
  }
}