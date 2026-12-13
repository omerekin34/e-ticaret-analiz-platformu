import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// GET: Dinamik parametreli filtreleme ile ürün listesi + kategoriler & tedarikçiler
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('categoryId') || '';
    const minPrice = searchParams.get('minPrice') || '';
    const maxPrice = searchParams.get('maxPrice') || '';

    const conditions: string[] = [];
    const values: (string | number)[] = [];

    if (search) {
      values.push(`%${search}\%`); conditions.push(`(p.product_name ILIKE $${values.length} OR p.sku ILIKE$${values.length})`); } if (categoryId) { values.push(Number(categoryId)); conditions.push(`p.category_id = $${values.length}`); } if (minPrice) { values.push(Number(minPrice)); conditions.push(`p.price >= $${values.length}`); } if (maxPrice) { values.push(Number(maxPrice)); conditions.push(`p.price <= $${values.length}`); }  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [productsRes, categoriesRes, suppliersRes] = await Promise.all([
      pool.query(
        `SELECT p.product_id, p.product_name, p.sku, p.price::float, p.stock_quantity,
                p.category_id, c.category_name, p.supplier_id, s.company_name AS supplier_name
         FROM products p
         INNER JOIN categories c ON p.category_id = c.category_id
         INNER JOIN suppliers s ON p.supplier_id = s.supplier_id
         ${whereClause}
         ORDER BY p.product_id DESC
         LIMIT 100`,
        values
      ),
      pool.query('SELECT category_id, category_name FROM categories ORDER BY category_name'),
      pool.query('SELECT supplier_id, company_name FROM suppliers ORDER BY company_name'),
    ]);

    return NextResponse.json({
      products: productsRes.rows,
      categories: categoriesRes.rows,
      suppliers: suppliersRes.rows,
    });
  } catch (error) {
    console.error('Products GET hatası:', error);
    return NextResponse.json({ error: 'Ürünler alınamadı' }, { status: 500 });
  }
}

// POST: Yeni ürün ekleme (İş kuralları: zorunlu alanlar, fiyat > 0, stok >= 0, benzersiz SKU)
export async function POST(req: Request) {
  try {
    const { product_name, sku, price, stock_quantity, category_id, supplier_id } = await req.json();

    if (!product_name || !sku || !category_id || !supplier_id) {
      return NextResponse.json({ error: 'Tüm zorunlu alanları doldurunuz.' }, { status: 400 });
    }
    if (Number(price) <= 0) {
      return NextResponse.json({ error: 'İş Kuralı İhlali: Ürün fiyatı 0 veya negatif olamaz!' }, { status: 400 });
    }
    if (Number(stock_quantity) < 0) {
      return NextResponse.json({ error: 'İş Kuralı İhlali: Stok miktarı negatif olamaz!' }, { status: 400 });
    }

    const result = await pool.query(
      `INSERT INTO products (category_id, supplier_id, product_name, sku, price, stock_quantity)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [Number(category_id), Number(supplier_id), product_name.trim(), sku.trim(), Number(price), Number(stock_quantity)]
    );

    return NextResponse.json({ message: 'Ürün başarıyla eklendi.', product: result.rows[0] }, { status: 201 });
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr.code === '23505') {
      return NextResponse.json({ error: 'İş Kuralı İhlali: Bu SKU kodu zaten sistemde kayıtlı!' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Ürün eklenirken hata oluştu.' }, { status: 500 });
  }
}

// PUT: Ürün fiyat ve stok güncelleme
export async function PUT(req: Request) {
  try {
    const { product_id, price, stock_quantity } = await req.json();
    if (Number(price) <= 0 || Number(stock_quantity) < 0) {
      return NextResponse.json({ error: 'İş Kuralı İhlali: Fiyat > 0 ve Stok >= 0 olmalıdır!' }, { status: 400 });
    }

    await pool.query(
      `UPDATE products SET price = $1, stock_quantity = $2 WHERE product_id = $3`,
      [Number(price), Number(stock_quantity), Number(product_id)]
    );

    return NextResponse.json({ message: 'Ürün başarıyla güncellendi.' });
  } catch {
    return NextResponse.json({ error: 'Ürün güncellenemedi.' }, { status: 500 });
  }
}

// DELETE: Ürün silme (İlişkisel bütünlük koruması: siparişteki ürün silinemez)
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    await pool.query('DELETE FROM products WHERE product_id = $1', [Number(id)]);
    return NextResponse.json({ message: 'Ürün başarıyla silindi.' });
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr.code === '23503') {
      return NextResponse.json(
        { error: 'İş Kuralı İhlali: Sipariş geçmişi bulunan ürün silinemez (Referential Integrity)!' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Ürün silinemedi.' }, { status: 500 });
  }
}