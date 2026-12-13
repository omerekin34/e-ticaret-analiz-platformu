import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { ANALYTICAL_QUERIES } from '@/lib/queries';

export async function POST(req: Request) {
  try {
    const { queryId } = await req.json();
    const found = ANALYTICAL_QUERIES.find((q) => q.id === Number(queryId));

    if (!found) {
      return NextResponse.json({ error: 'Geçersiz sorgu numarası' }, { status: 400 });
    }

    const result = await pool.query(found.sql);
    return NextResponse.json({
      query: found,
      rows: result.rows,
      rowCount: result.rowCount,
    });
  } catch (error) {
    console.error('SQL Runner hatası:', error);
    return NextResponse.json({ error: 'Sorgu çalıştırılırken hata oluştu' }, { status: 500 });
  }
}