import FilePreviewModal from "./FilePreviewModal";
import { fetchAccessRequestAttachment } from "../api/accessRequest";

/** หน้าต่างดูไฟล์แนบของคำขอเข้าถึงข้อมูล (ใช้ตัวดูไฟล์ร่วมกับไฟล์ในชุดข้อมูล) */
export default function AttachmentPreviewModal({ requestId, fileName, title = "รายละเอียดคำขอเพิ่มเติม", onClose }) {
  return (
    <FilePreviewModal
      title={title}
      subtitle={`ไฟล์แนบ: ${fileName}`}
      fileName={fileName}
      fetchBlob={() => fetchAccessRequestAttachment(requestId)}
      onClose={onClose}
    />
  );
}
