package th.ac.mju.datahub.util;

import th.ac.mju.datahub.exception.ValidationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

@Component
public class FileStorageUtil {

    @Value("${file.upload-dir}")
    private String uploadDir;

    public String store(MultipartFile file, String datasetId) {
        if (file == null || file.isEmpty()) {
            throw new ValidationException("กรุณาเลือกไฟล์ที่ต้องการอัปโหลด");
        }

        try {
            Path dirPath = Paths.get(uploadDir, datasetId);
            Files.createDirectories(dirPath);

            String originalName = file.getOriginalFilename();
            // UUID กันชื่อชนกัน: ชื่อไทยถูก sanitize เป็น "_" ทำให้หลายไฟล์ที่อัปโหลดพร้อมกันอาจได้ชื่อเดียวกัน
            String safeName = System.currentTimeMillis() + "_" + java.util.UUID.randomUUID().toString().substring(0, 8) + "_" +
                (originalName == null ? "file" : originalName).replaceAll("[^a-zA-Z0-9._-]", "_");
            Path targetPath = dirPath.resolve(safeName);

            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            return targetPath.toString();
        } catch (IOException e) {
            throw new ValidationException("อัปโหลดไฟล์ไม่สำเร็จ: " + e.getMessage());
        }
    }

    /** SHA-256 ของไฟล์บนดิสก์ (hex ตัวพิมพ์เล็ก) */
    public String sha256(String filePath) {
        try (java.io.InputStream in = Files.newInputStream(Paths.get(filePath))) {
            java.security.MessageDigest digest = java.security.MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[8192];
            int n;
            while ((n = in.read(buffer)) != -1) {
                digest.update(buffer, 0, n);
            }
            StringBuilder hex = new StringBuilder();
            for (byte b : digest.digest()) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (IOException | java.security.NoSuchAlgorithmException e) {
            throw new ValidationException("ตรวจสอบเนื้อหาไฟล์ไม่สำเร็จ: " + e.getMessage());
        }
    }

    public String humanReadableSize(long bytes) {
        if (bytes < 1024) return bytes + " B";
        int exp = (int) (Math.log(bytes) / Math.log(1024));
        String unit = "KMGTPE".charAt(exp - 1) + "B";
        return String.format("%.1f %s", bytes / Math.pow(1024, exp), unit);
    }

    public void delete(String filePath) {
        try {
            if (filePath != null) Files.deleteIfExists(Paths.get(filePath));
        } catch (IOException ignored) {
            // ไม่ block การลบ record หลักถ้าลบไฟล์จริงไม่สำเร็จ
        }
    }
}