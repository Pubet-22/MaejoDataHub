package th.ac.mju.datahub.entity;

/** ชนิดของการเปลี่ยนแปลงที่ทำให้เกิด Version ใหม่ของชุดข้อมูล */
public enum VersionChangeType {
    INITIAL,   // อัปโหลดชุดข้อมูลครั้งแรก (Version 1)
    ADD,       // เจ้าของกด "เพิ่มไฟล์"
    REPLACE,   // เจ้าของ "แทนที่ไฟล์" ที่ถูกรายงาน
    DELETE     // เจ้าของลบไฟล์ (ไฟล์ถูกเก็บเป็นประวัติ ไม่ได้ลบจริง)
}
