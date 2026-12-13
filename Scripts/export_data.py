import os, csv, psycopg2
from dotenv import load_dotenv

load_dotenv()
os.makedirs("Data", exist_ok=True)
tables = ["users", "user_profiles", "addresses", "categories", "suppliers",
          "products", "coupons", "orders", "order_items", "payments", "reviews"]

conn = psycopg2.connect(os.getenv("DATABASE_URL"))
cur = conn.cursor()

for t in tables:
    cur.execute(f"SELECT * FROM {t};")
    rows = cur.fetchall()
    cols = [desc[0] for desc in cur.description]
    with open(f"Data/{t}.csv", "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(cols)
        writer.writerows(rows)

cur.close()
conn.close()
print("Başarılı! Tüm tablolar Data/ klasörüne CSV olarak aktarıldı.")