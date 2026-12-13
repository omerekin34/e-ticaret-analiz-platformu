import os
import random
from datetime import datetime, timedelta
import psycopg2
from faker import Faker
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

fake = Faker("tr_TR")
random.seed(42)
Faker.seed(42)

def seed_database():
    conn = psycopg2.connect(DATABASE_URL)
    cur = conn.cursor()

    print("Veritabanına bağlanıldı. Veri aktarımı başlıyor...")

    # 1. KATEGORİLER (8 kayıt)
    categories_data = [
        ("Elektronik", "Telefon, bilgisayar, kulaklık ve akıllı cihazlar"),
        ("Giyim", "Erkek, kadın ve spor giyim ürünleri"),
        ("Ev & Yaşam", "Mobilya, dekorasyon ve mutfak gereçleri"),
        ("Spor & Outdoor", "Fitness, kamp ve spor ekipmanları"),
        ("Kitap & Kırtasiye", "Roman, akademik kitaplar ve ofis malzemeleri"),
        ("Kozmetik", "Cilt bakımı, parfüm ve kişisel bakım"),
        ("Anne & Bebek", "Bebek bakım ve oyuncak ürünleri"),
        ("Aksesuar", "Saat, çanta, gözlük ve takı")
    ]
    category_ids = []
    for name, desc in categories_data:
        cur.execute(
            "INSERT INTO categories (category_name, description) VALUES (%s, %s) RETURNING category_id;",
            (name, desc)
        )
        category_ids.append(cur.fetchone()[0])

    # 2. TEDARİKÇİLER (15 kayıt)
    countries = ["Türkiye", "Türkiye", "Türkiye", "Almanya", "Çin", "İtalya", "ABD"]
    supplier_ids = []
    for i in range(15):
        company = f"{fake.company()} #{i+1}"
        email = f"iletisim{i+1}@{fake.domain_name()}"
        country = random.choice(countries)
        cur.execute(
            "INSERT INTO suppliers (company_name, contact_email, country) VALUES (%s, %s, %s) RETURNING supplier_id;",
            (company, email, country)
        )
        supplier_ids.append(cur.fetchone()[0])

    # 3. ÜRÜNLER (80 kayıt)
    product_prefixes = ["Pro", "Ultra", "Klasik", "Akıllı", "Premium", "Ekonomik", "Yeni Nesil", "Mini"]
    product_nouns = ["Kulaklık", "Klavye", "Ceket", "Ayakkabı", "Kahve Makinesi", "Sırt Çantası",
                     "Akıllı Saat", "Mouse", "Masa Lambası", "Termos", "Parfüm", "Tişört", "Monitör", "Kitap Seti"]
    products_info = [] # (product_id, price)
    for i in range(80):
        cat_id = random.choice(category_ids)
        sup_id = random.choice(supplier_ids)
        p_name = f"{random.choice(product_prefixes)} {random.choice(product_nouns)} {i+100}"
        sku = f"SKU-{10000 + i}"
        price = round(random.uniform(75.0, 18500.0), 2)
        stock = random.randint(0, 250)
        is_active = stock > 0
        cur.execute(
            """INSERT INTO products (category_id, supplier_id, product_name, sku, price, stock_quantity, is_active)
               VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING product_id;""",
            (cat_id, sup_id, p_name, sku, price, stock, is_active)
        )
        products_info.append((cur.fetchone()[0], price))

    # 4. KUPONLAR (10 kayıt)
    coupon_ids = []
    for i in range(10):
        code = f"INDIRIM{(i+1)*5}_{2026}"
        disc = random.choice([5, 10, 15, 20, 25, 30])
        min_amt = random.choice([250, 500, 1000, 2000])
        valid_until = datetime.now().date() + timedelta(days=random.randint(-30, 180))
        is_active = valid_until >= datetime.now().date()
        cur.execute(
            """INSERT INTO coupons (code, discount_percent, min_order_amount, valid_until, is_active)
               VALUES (%s, %s, %s, %s, %s) RETURNING coupon_id;""",
            (code, disc, min_amt, valid_until, is_active)
        )
        coupon_ids.append((cur.fetchone()[0], disc))

    # 5. KULLANICILAR, PROFİLLER VE ADRESLER (150 kullanıcı, 150 profil, ~220 adres)
    cities = ["İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Adana", "Konya", "Kocaeli", "Gaziantep", "Eskişehir"]
    genders = ["Kadın", "Erkek", "Belirtilmedi"]
    user_addresses = {} # user_id -> [address_id, ...]
    user_ids = []

    for i in range(150):
        full_name = fake.name()
        email = f"user{i+1}_{fake.user_name()}@example.com"
        pw_hash = fake.sha256()
        role = "admin" if i < 3 else "customer"
        created_at = fake.date_time_between(start_date="-2y", end_date="now")

        cur.execute(
            """INSERT INTO users (full_name, email, password_hash, role, created_at)
               VALUES (%s, %s, %s, %s, %s) RETURNING user_id;""",
            (full_name, email, pw_hash, role, created_at)
        )
        uid = cur.fetchone()[0]
        user_ids.append(uid)

        # Profil (1-1)
        phone = f"05{random.randint(30,55)}{random.randint(1000000, 9999999)}"
        birth_date = fake.date_of_birth(minimum_age=18, maximum_age=65)
        gender = random.choice(genders)
        points = random.randint(0, 5000)
        cur.execute(
            """INSERT INTO user_profiles (user_id, phone, birth_date, gender, loyalty_points)
               VALUES (%s, %s, %s, %s, %s);""",
            (uid, phone, birth_date, gender, points)
        )

        # Adresler (1-N: her kullanıcıya 1 veya 2 adres)
        user_addresses[uid] = []
        for a_idx in range(random.choice([1, 1, 2])):
            title = "Ev" if a_idx == 0 else "İş"
            city = random.choice(cities)
            district = fake.city_suffix() + " Merkez"
            full_addr = fake.address().replace("\n", " ")
            postal = str(random.randint(10000, 81999))
            cur.execute(
                """INSERT INTO addresses (user_id, title, city, district, full_address, postal_code)
                   VALUES (%s, %s, %s, %s, %s, %s) RETURNING address_id;""",
                (uid, title, city, district, full_addr, postal)
            )
            user_addresses[uid].append(cur.fetchone()[0])

    # 6. SİPARİŞLER, SİPARİŞ KALEMLERİ VE ÖDEMELER (550 sipariş, ~1400 kalem, 550 ödeme)
    # Not: İlk 130 kullanıcı sipariş versin; son 20 kullanıcı hiç sipariş vermesin (LEFT JOIN sorguları için!)
    # Not: Son 6 ürün hiç satılmasın ("Hiç satılmayan ürünler" sorgusu için!)
    active_buyers = user_ids[:130]
    sellable_products = products_info[:-6]
    statuses = ["Teslim Edildi", "Teslim Edildi", "Teslim Edildi", "Kargoda", "Hazırlanıyor", "İptal Edildi"]
    pay_methods = ["Kredi Kartı", "Kredi Kartı", "Banka Kartı", "Havale/EFT", "Kapıda Ödeme"]

    for _ in range(550):
        uid = random.choice(active_buyers)
        addr_id = random.choice(user_addresses[uid])
        use_coupon = random.random() < 0.25
        coupon_choice = random.choice(coupon_ids) if use_coupon else (None, 0)
        coupon_id, disc_pct = coupon_choice

        order_date = fake.date_time_between(start_date="-1y", end_date="now")
        status = random.choice(statuses)

        # Siparişteki ürünleri seç (1 ile 4 arası farklı ürün)
        chosen_products = random.sample(sellable_products, k=random.randint(1, 4))
        subtotal = 0.0
        items_to_insert = []
        for pid, price in chosen_products:
            qty = random.randint(1, 4)
            subtotal += price * qty
            items_to_insert.append((pid, qty, price))

        total_amount = round(subtotal * (1 - disc_pct / 100.0), 2)

        cur.execute(
            """INSERT INTO orders (user_id, address_id, coupon_id, order_date, status, total_amount)
               VALUES (%s, %s, %s, %s, %s, %s) RETURNING order_id;""",
            (uid, addr_id, coupon_id, order_date, status, total_amount)
        )
        oid = cur.fetchone()[0]

        for pid, qty, price in items_to_insert:
            cur.execute(
                """INSERT INTO order_items (order_id, product_id, quantity, unit_price)
                   VALUES (%s, %s, %s, %s);""",
                (oid, pid, qty, price)
            )

        # Ödeme kaydı
        pay_status = "İade Edildi" if status == "İptal Edildi" else "Tamamlandı"
        cur.execute(
            """INSERT INTO payments (order_id, payment_method, amount, payment_status, paid_at)
               VALUES (%s, %s, %s, %s, %s);""",
            (oid, random.choice(pay_methods), total_amount, pay_status, order_date)
        )

    # 7. ÜRÜN YORUMLARI (350 benzersiz kullanıcı-ürün yorumu)
    review_pairs = set()
    comments_pool = [
        "Ürün tam beklediğim gibi geldi, çok memnunum.",
        "Kargo biraz geç geldi ama ürün kaliteli.",
        "Fiyat performans açısından harika.",
        "Paketleme çok özenliydi, teşekkürler.",
        "Beklediğimden biraz küçük çıktı ama idare eder.",
        "Kesinlikle tavsiye ederim, tekrar alacağım."
    ]
    while len(review_pairs) < 350:
        uid = random.choice(active_buyers)
        pid = random.choice(sellable_products)[0]
        if (uid, pid) not in review_pairs:
            review_pairs.add((uid, pid))
            rating = random.choices([1, 2, 3, 4, 5], weights=[5, 8, 15, 32, 40])[0]
            comment = random.choice(comments_pool)
            rev_date = fake.date_time_between(start_date="-1y", end_date="now")
            cur.execute(
                """INSERT INTO reviews (user_id, product_id, rating, comment, created_at)
                   VALUES (%s, %s, %s, %s, %s);""",
                (uid, pid, rating, comment, rev_date)
            )

    conn.commit()
    cur.close()
    conn.close()
    print("Başarılı! Tüm tablolara 3.000+ gerçekçi kayıt eklendi.")

if __name__ == "__main__":
    seed_database()