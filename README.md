# E-Ticaret Analiz Platformu

**Veritabanı Yönetim Sistemleri Dönem Projesi** kapsamında geliştirilen bu proje; 3. Normal Form (3NF) kurallarına uygun ilişkisel bir veritabanı mimarisini, ileri düzey SQL analiz sorgularını ve tüm verileri canlı olarak yönetip görselleştiren web tabanlı bir karar destek platformunu içerir.

---

## Geliştirici

* **Ömer Ekin** – Veritabanı Tasarımı (3NF), ER Diyagramı, Veri Seti Hazırlama (Python/Faker), Backend API, 12 İleri Düzey SQL Analizi, Dashboard Geliştirme, Test Senaryoları ve Dokümantasyon

---

## Kullanılan Teknolojiler

* **Veritabanı:** PostgreSQL (Neon Serverless)
* **Web Uygulaması (Frontend & Backend):** Next.js (App Router), React, TypeScript, Tailwind CSS
* **Veritabanı Sürücüsü:** `pg` (node-postgres)
* **Veri Görselleştirme:** Recharts, Lucide React
* **Veri Üretimi, Aktarım ve Yedekleme:** Python 3 (`psycopg2-binary`, `Faker`, `python-dotenv`)
* **ER Diyagramı:** dbdiagram.io

---

## Veri Kaynakları ve Veritabanı Yapısı

* Veritabanı **11 ilişkisel tablodan** (`users`, `user_profiles`, `addresses`, `categories`, `suppliers`, `products`, `coupons`, `orders`, `order_items`, `payments`, `reviews`) ve **3 adet View**'dan (`vw_product_catalog`, `vw_customer_summary`, `vw_monthly_sales`) oluşmaktadır.
* Tüm veriler `Scripts/seed_data.py` aracılığıyla Python `Faker (tr_TR)` kütüphanesi kullanılarak ilişkisel bütünlüğe uygun şekilde üretilmiş ve veritabanına **3.000+ gerçekçi kayıt** aktarılmıştır.
* Tabloların tamamı dışa aktarılarak `Data/` klasöründe CSV formatında ve `Database.sql` dosyasında tam yedek olarak paylaşılmıştır.

---

## Proje Klasör Yapısı

* `source-code/`: Next.js web uygulaması kaynak kodları (Dashboard, Ürün CRUD, SQL Sorgu Paneli)
* `Scripts/`: Veri üretimi (`seed_data.py`), CSV dışa aktarma (`export_data.py`) ve SQL yedekleme (`backup_db.py`) kodları
* `Data/`: Veritabanındaki 11 tablonun CSV formatındaki veri setleri
* `TumKodlar.sql`: Tablo oluşturma (DDL), View tanımları, CRUD örnekleri ve 12 ileri düzey analiz sorgusu
* `Database.sql`: Şema ve 3.000+ kaydı içeren tam PostgreSQL veritabanı yedeği
* `ER_Diagram.pdf`: 11 tabloluk ilişkisel veritabanı ER diyagramı
* `Project_Report.pdf`: Detaylı dönem projesi raporu

---

## Kurulum ve Çalıştırma

### 1. Repoyu Klonlayın
```bash
git clone <GITHUB_REPO_LINKI>
cd Veritabani_Donem_Proje