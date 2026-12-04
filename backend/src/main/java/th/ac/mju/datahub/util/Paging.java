package th.ac.mju.datahub.util;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** ตัวช่วยสร้าง Pageable และพารามิเตอร์สำหรับ query แบบแบ่งหน้า */
public final class Paging {

    public static final int DEFAULT_SIZE = 10;
    public static final int MAX_SIZE = 100;

    private Paging() {
    }

    /** page == null = ไม่แบ่งหน้า (ดึงทั้งหมด) ใช้กับหน้าที่ต้องการรายการครบ เช่น เช็คคำขอที่อนุมัติแล้ว */
    public static Pageable of(Integer page, Integer size, Sort sort) {
        if (page == null) {
            return Pageable.unpaged(sort);
        }
        int safeSize = (size == null || size < 1) ? DEFAULT_SIZE : Math.min(size, MAX_SIZE);
        return PageRequest.of(Math.max(page, 0), safeSize, sort);
    }

    /** คำค้นสำหรับ LIKE: ตัดช่องว่าง แปลงเป็นตัวเล็ก และ escape % _ ด้วย ! (ESCAPE '!' ใน query) ให้ค้นแบบตัวอักษรตรงตัว; ว่าง = null */
    public static String likeKeyword(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return null;
        }
        String escaped = keyword.trim().toLowerCase()
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");
        return "%" + escaped + "%";
    }

    public static String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    /** แปลงค่าตัวกรองเป็น enum (ไม่สนตัวพิมพ์); ว่าง = null; ค่าที่ไม่มีอยู่จริงโยน IllegalArgumentException */
    public static <E extends Enum<E>> E parseEnum(Class<E> type, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return Enum.valueOf(type, value.trim().toUpperCase());
    }
}
