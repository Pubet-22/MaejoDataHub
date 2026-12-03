# Maejo DataHub

ระบบบริหารจัดการข้อมูลกลางทางด้านการเกษตรและวิทยาศาสตร์

| โฟลเดอร์ | เนื้อหา |
|---|---|
| `backend/` | Spring Boot (Java 21) พอร์ต 8090 |
| `frontend/` | React + Vite พอร์ต 5173 |
| `database/` | โครงสร้างฐานข้อมูล MySQL (ไม่มีข้อมูล) |

## สิ่งที่ต้องมี

- Java 21 ขึ้นไป
- Node.js 20.19 ขึ้นไป
- MySQL 5.7 หรือ 8.x (หรือ MariaDB ใน XAMPP)

## ติดตั้งและรัน

### 1. สร้างฐานข้อมูล

import ไฟล์ `database/maejo_datahub_schema.sql` ซึ่งจะสร้างฐานข้อมูล `maejo_datahub` พร้อมตาราง, foreign key และ trigger

```
mysql -u root -p < database/maejo_datahub_schema.sql
```

หรือเปิดไฟล์ใน MySQL Workbench / phpMyAdmin แล้วกด Execute / Import

### 2. ตั้งค่า backend

คัดลอก `backend/src/main/resources/secrets.properties.example` เป็น `secrets.properties` ในโฟลเดอร์เดียวกัน แล้วแก้ค่า

```properties
DB_PASSWORD=รหัสผ่าน MySQL ของ root (ถ้าไม่มีรหัสผ่าน ให้เว้นว่างไว้)
JWT_SECRET=ข้อความสุ่มยาวอย่างน้อย 32 ตัวอักษร
```

ถ้า MySQL ไม่ได้อยู่ที่ `localhost:3306` หรือไม่ได้ใช้ผู้ใช้ `root` ให้ตั้ง `DB_HOST`, `DB_PORT`, `DB_USERNAME` เพิ่มในไฟล์เดียวกัน

### 3. รัน backend

```
cd backend
.\mvnw.cmd spring-boot:run
```

(macOS / Linux ใช้ `./mvnw spring-boot:run`)

รอจนขึ้น `Started DataHubApplication` ครั้งแรกระบบจะสร้างบัญชีแอดมินให้อัตโนมัติ

- username: `admin`
- password: `Admin123!`

### 4. รัน frontend

เปิดอีกหน้าต่างหนึ่ง

```
cd frontend
npm install
npm run dev
```

แล้วเปิด http://localhost:5173

## หมายเหตุ

- ไฟล์ที่ผู้ใช้อัปโหลดจะถูกเก็บในโฟลเดอร์ `uploads/` ข้าง backend
- ถ้าไม่ import ไฟล์ในข้อ 1 backend ยังสร้างตารางให้เองได้ แต่จะไม่มี foreign key และ trigger ซึ่งทำให้ยอดคำขอเข้าถึงข้อมูลของเจ้าของข้อมูลไม่ถูกนับ
