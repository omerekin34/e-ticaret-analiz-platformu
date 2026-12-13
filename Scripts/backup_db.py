import os, psycopg2
from dotenv import load_dotenv

load_dotenv()
tables = ["categories", "suppliers", "coupons", "users", "user_profiles",
          "addresses", "products", "orders", "order_items", "payments", "reviews"]

conn = psycopg2.connect(os.getenv("DATABASE_URL"))
cur = conn.cursor()

with open("Database.sql", "a", encoding="utf-8") as f:
    f.write("\n\n-- ============================================================================\n")
    f.write("-- VERİTABANI VERİ YEDEĞİ (3.000+ KAYIT)\n")
    f.write("-- ============================================================================\n\n")
    for t in tables:
        cur.execute(f"SELECT * FROM {t};")
        cols = [d[0] for d in cur.description]
        col_str = ", ".join(cols)
        for row in cur.fetchall():
            vals = []
            for v in row:
                if v is None: vals.append("NULL")
                elif isinstance(v, bool): vals.append("TRUE" if v else "FALSE")
                elif isinstance(v, (int, float)): vals.append(str(v))
                else: vals.append("'" + str(v).replace("'", "''") + "'")
            f.write(f"INSERT INTO {t} ({col_str}) VALUES ({', '.join(vals)});\n")
        f.write("\n")

cur.close()
conn.close()
print("Başarılı! Database.sql hem şema hem 3.000+ veriyle tam yedek oldu.")