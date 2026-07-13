# PromQL Query Reference

Run these at `http://localhost:9090/graph`.

## System health

1. **CPU usage %**
   ```
   100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[1m])) * 100)
   ```
   Higher = busier host.

2. **Memory usage %**
   ```
   (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100
   ```

3. **Disk usage %**
   ```
   (1 - (node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"})) * 100
   ```

## Application performance

4. **Request rate**
   ```
   sum(rate(brainbytes_http_requests_total[5m]))
   ```
   Requests per second. Should be 0 unless the simulator is running.

5. **5xx error rate**
   ```
   brainbytes:http_error_rate:ratio5m
   ```
   Real backend errors (bugs, DB issues). Should normally be ~0.

6. **4xx error rate**
   ```
   brainbytes:http_client_error_rate:ratio5m
   ```
   Bad requests (missing fields, etc). The `error-spike` simulation scenario
   raises this one, not #5, since it triggers input validation errors.

7. **Average response time**
   ```
   brainbytes:http_request_duration:avg5m
   ```

## Container resources

8. **Backend container CPU**
   ```
   rate(container_cpu_usage_seconds_total{name="brainbytes-ai-backend-1"}[1m]) * 100
   ```

9. **Backend container memory (MiB)**
   ```
   container_memory_usage_bytes{name="brainbytes-ai-backend-1"} / 1024 / 1024
   ```

## Business metrics

10. **Sessions by subject**
    ```
    sum by (subject) (brainbytes_tutoring_sessions_total)
    ```

11. **AI response time by subject**
    ```
    sum by (subject) (rate(brainbytes_ai_response_time_seconds_sum[5m])) / sum by (subject) (rate(brainbytes_ai_response_time_seconds_count[5m]))
    ```

12. **Mobile traffic share**
    ```
    sum(brainbytes_mobile_requests_total) / sum(brainbytes_http_requests_total)
    ```

## Note

Since there are no real users yet, most of these will show 0 or nothing at
all until you run `node monitoring/simulate-traffic.js normal` first.
