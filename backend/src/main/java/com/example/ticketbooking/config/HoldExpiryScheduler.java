
package com.example.ticketbooking.config;

import com.example.ticketbooking.repository.ShowSeatRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@EnableScheduling
@RequiredArgsConstructor
@Slf4j
public class HoldExpiryScheduler {

    private final ShowSeatRepository showSeatRepository;

    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void releaseExpiredHolds() {
        int released = showSeatRepository.updateExpiredHolds(LocalDateTime.now());

        if (released > 0) {
            log.info("Released {} expired seat holds", released);
        }
    }
}
