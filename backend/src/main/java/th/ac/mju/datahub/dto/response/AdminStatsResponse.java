package th.ac.mju.datahub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminStatsResponse {
    private long totalUsers;
    private long totalDataOwners;
    private long totalDatasets;
    private long totalDownloads;
    private long pendingAccessRequests;
    private long pendingReports;
}