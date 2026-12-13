'use client';

import { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  LayoutDashboard, Package, Database, Play, Code, Plus, Trash2, Search, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { ANALYTICAL_QUERIES, SqlQueryItem } from '@/lib/queries';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];

interface DashboardData {
  kpis: {
    total_revenue: string;
    total_orders: string;
    total_customers: string;
    total_products: string;
    avg_order_value: string;
  };
  monthlySales: { sales_month: string; order_count: number; monthly_revenue: number }[];
  categorySales: { name: string; revenue: number; units: number }[];
  citySales: { name: string; revenue: number; orders: number }[];
  paymentMethods: { name: string; count: number; total: number }[];
  orderStatuses: { name: string; count: number }[];
}

interface Product {
  product_id: number;
  product_name: string;
  sku: string;
  price: number;
  stock_quantity: number;
  category_name: string;
  supplier_name: string;
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'sql'>('dashboard');
  const [dashData, setDashData] = useState<DashboardData | null>(null);

  // Ürünler state
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ category_id: number; category_name: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ supplier_id: number; company_name: string }[]>([]);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [form, setForm] = useState({ product_name: '', sku: '', price: '', stock_quantity: '', category_id: '', supplier_id: '' });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // SQL Runner state
  const [selectedQuery, setSelectedQuery] = useState<SqlQueryItem | null>(null);
  const [showCodeId, setShowCodeId] = useState<number | null>(null);
  const [sqlResult, setSqlResult] = useState<{ rows: Record<string, unknown>[]; rowCount: number } | null>(null);
  const [sqlLoading, setSqlLoading] = useState(false);

  const loadDashboard = async () => {
    const res = await fetch('/api/dashboard');
    if (res.ok) setDashData(await res.json());
  };

  const loadProducts = async () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (filterCat) params.set('categoryId', filterCat);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);

    const res = await fetch(`/api/products?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products);
      setCategories(data.categories);
      setSuppliers(data.suppliers);
    }
  };

  useEffect(() => {
    loadDashboard();
    loadProducts();
  }, []);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback({ type: 'success', text: data.message });
      setForm({ product_name: '', sku: '', price: '', stock_quantity: '', category_id: '', supplier_id: '' });
      loadProducts();
      loadDashboard();
    } else {
      setFeedback({ type: 'error', text: data.error });
    }
  };

  const handleDeleteProduct = async (id: number) => {
    setFeedback(null);
    const res = await fetch(`/api/products?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      setFeedback({ type: 'success', text: data.message });
      loadProducts();
      loadDashboard();
    } else {
      setFeedback({ type: 'error', text: data.error });
    }
  };

  const handleRunQuery = async (query: SqlQueryItem) => {
    setSelectedQuery(query);
    setSqlLoading(true);
    setSqlResult(null);
    const res = await fetch('/api/sql-runner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queryId: query.id }),
    });
    if (res.ok) {
      const data = await res.json();
      setSqlResult({ rows: data.rows, rowCount: data.rowCount });
    }
    setSqlLoading(false);
  };

  const formatTL = (val: number | string) =>
    new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(Number(val || 0));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Üst Menü */}
      <header className="bg-slate-900 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">E-Ticaret Analiz Platformu</h1>
            <p className="text-xs text-slate-400">Veritabanı Yönetim Sistemleri Dönem Projesi • PostgreSQL (Neon) + Next.js</p>
          </div>
          <nav className="flex gap-2">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <LayoutDashboard size={16} /> Dashboard
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'products' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Package size={16} /> Ürün Yönetimi (CRUD)
            </button>
            <button
              onClick={() => setActiveTab('sql')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'sql' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Database size={16} /> SQL Sorgu Paneli (12 Analiz)
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* SEKME 1: DASHBOARD */}
        {activeTab === 'dashboard' && dashData && (
          <div className="space-y-8">
            {/* 5 KPI Kartı */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Toplam Ciro', value: formatTL(dashData.kpis.total_revenue), color: 'border-blue-500' },
                { label: 'Toplam Sipariş', value: dashData.kpis.total_orders, color: 'border-emerald-500' },
                { label: 'Aktif Müşteri', value: dashData.kpis.total_customers, color: 'border-violet-500' },
                { label: 'Katalog Ürünü', value: dashData.kpis.total_products, color: 'border-amber-500' },
                { label: 'Ortalama Sepet', value: formatTL(dashData.kpis.avg_order_value), color: 'border-rose-500' },
              ].map((kpi, idx) => (
                <div key={idx} className={`bg-white p-5 rounded-xl shadow-sm border-l-4 ${kpi.color}`}>
                  <p className="text-xs font-medium text-slate-500 uppercase">{kpi.label}</p>
                  <p className="text-2xl font-bold mt-1">{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* 5 Grafik */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Grafik 1: Aylık Ciro Trendi */}
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="font-semibold mb-4">1. Aylık Ciro Trendi (TL)</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashData.monthlySales}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="sales_month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Line type="monotone" dataKey="monthly_revenue" name="Ciro (TL)" stroke="#2563eb" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Grafik 2: Kategori Bazlı Ciro */}
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="font-semibold mb-4">2. Kategori Bazlı Satış Cirosu</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashData.categorySales}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" fontSize={11} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="revenue" name="Ciro (TL)" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Grafik 3: Şehir Bazlı Sipariş */}
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="font-semibold mb-4">3. Şehir Bazlı Sipariş Sayısı</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashData.citySales} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" fontSize={12} />
                      <YAxis dataKey="name" type="category" width={85} fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="orders" name="Sipariş" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Grafik 4: Ödeme Yöntemleri */}
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="font-semibold mb-4">4. Ödeme Yöntemleri Dağılımı</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={dashData.paymentMethods} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                        {dashData.paymentMethods.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Grafik 5: Sipariş Durumları */}
              <div className="bg-white p-6 rounded-xl shadow-sm lg:col-span-2">
                <h2 className="font-semibold mb-4">5. Sipariş Durum Dağılımı</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashData.orderStatuses}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="count" name="Sipariş Adedi" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SEKME 2: ÜRÜN YÖNETİMİ (CRUD & FİLTRELEME) */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            {feedback && (
              <div className={`p-4 rounded-lg flex items-center gap-2 text-sm font-medium ${
                feedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                {feedback.text}
              </div>
            )}

            {/* Yeni Ürün Ekleme Formu */}
            <form onSubmit={handleAddProduct} className="bg-white p-6 rounded-xl shadow-sm space-y-4">
              <h2 className="font-semibold flex items-center gap-2"><Plus size={18} /> Yeni Ürün Ekle (İş Kurallı)</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <input placeholder="Ürün Adı" value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
                <input placeholder="SKU (Örn: SKU-9999)" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
                <input type="number" step="0.01" placeholder="Fiyat (TL)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
                <input type="number" placeholder="Stok" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
                  <option value="">Kategori Seç</option>
                  {categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
                </select>
                <select value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
                  <option value="">Tedarikçi Seç</option>
                  {suppliers.map((s) => <option key={s.supplier_id} value={s.supplier_id}>{s.company_name}</option>)}
                </select>
              </div>
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium">
                Ürünü Kaydet
              </button>
            </form>

            {/* Dinamik Filtreleme */}
            <div className="bg-white p-4 rounded-xl shadow-sm flex flex-wrap gap-3 items-center">
              <div className="flex items-center border rounded-lg px-3 py-2 flex-1 min-w-[200px]">
                <Search size={16} className="text-slate-400 mr-2" />
                <input placeholder="Ürün adı veya SKU ara..." value={search} onChange={(e) => setSearch(e.target.value)} className="outline-none text-sm w-full" />
              </div>
              <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                <option value="">Tüm Kategoriler</option>
                {categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
              </select>
              <input type="number" placeholder="Min Fiyat" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-28" />
              <input type="number" placeholder="Max Fiyat" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-28" />
              <button onClick={loadProducts} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium">Filtrele</button>
            </div>

            {/* Ürün Tablosu */}
            <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-100 text-slate-600 uppercase text-xs">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Ürün Adı</th>
                    <th className="p-3">SKU</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Tedarikçi</th>
                    <th className="p-3">Fiyat</th>
                    <th className="p-3">Stok</th>
                    <th className="p-3 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {products.map((p) => (
                    <tr key={p.product_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono text-xs">{p.product_id}</td>
                      <td className="p-3 font-medium">{p.product_name}</td>
                      <td className="p-3 font-mono text-xs text-slate-500">{p.sku}</td>
                      <td className="p-3">{p.category_name}</td>
                      <td className="p-3 text-slate-600">{p.supplier_name}</td>
                      <td className="p-3 font-semibold">{formatTL(p.price)}</td>
                      <td className="p-3">{p.stock_quantity}</td>
                      <td className="p-3 text-right">
                        <button onClick={() => handleDeleteProduct(p.product_id)} className="text-rose-600 hover:text-rose-800 p-1" title="Sil">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SEKME 3: SQL SORGULAMA VE RAPORLAMA PANELİ */}
        {activeTab === 'sql' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b bg-slate-100 font-semibold text-sm">
                İleri Düzey SQL Analiz Sorguları (12 Sorgu — Canlı Veritabanı Çalıştırma)
              </div>
              <div className="divide-y">
                {ANALYTICAL_QUERIES.map((q) => (
                  <div key={q.id} className="p-4 hover:bg-slate-50">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="inline-block bg-blue-100 text-blue-800 text-xs font-bold px-2 py-0.5 rounded mr-2">#{q.id}</span>
                        <span className="font-semibold text-sm">{q.name}</span>
                        <p className="text-xs text-slate-500 mt-1">{q.purpose}</p>
                        <span className="inline-block mt-1 text-[11px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded">{q.technique}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowCodeId(showCodeId === q.id ? null : q.id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium hover:bg-slate-100"
                        >
                          <Code size={14} /> Kodu Gör
                        </button>
                        <button
                          onClick={() => handleRunQuery(q)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                        >
                          <Play size={14} /> Çalıştır
                        </button>
                      </div>
                    </div>
                    {showCodeId === q.id && (
                      <pre className="mt-3 bg-slate-900 text-emerald-400 p-4 rounded-lg text-xs overflow-x-auto font-mono">
                        {q.sql}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Sorgu Sonuç Tablosu */}
            {selectedQuery && (
              <div className="bg-white rounded-xl shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-sm">
                    Sonuç: #{selectedQuery.id} — {selectedQuery.name}
                  </h3>
                  {sqlResult && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full font-medium">
                      {sqlResult.rowCount} kayıt döndü
                    </span>
                  )}
                </div>
                {sqlLoading ? (
                  <p className="text-sm text-slate-500">Sorgu veritabanında çalıştırılıyor...</p>
                ) : sqlResult && sqlResult.rows.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border">
                      <thead className="bg-slate-100 uppercase">
                        <tr>
                          {Object.keys(sqlResult.rows[0]).map((col) => (
                            <th key={col} className="p-2.5 border">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sqlResult.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-50">
                            {Object.values(row).map((val, cIdx) => (
                              <td key={cIdx} className="p-2.5 border">{String(val ?? '-')}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">Kayıt bulunamadı.</p>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}