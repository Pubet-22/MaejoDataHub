package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "data_owner")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataOwner {

    @Id
    @Column(name = "user_id", length = 50)
    private String userId;

    @Column(name = "total_downloads", nullable = false)
    private Integer totalDownloads = 0;

    @Column(name = "total_requests", nullable = false)
    private Integer totalRequests = 0;

    @Column(name = "total_approve", nullable = false)
    private Integer totalApprove = 0;

    @Column(name = "rejected_requests", nullable = false)
    private Integer rejectedRequests = 0;
}