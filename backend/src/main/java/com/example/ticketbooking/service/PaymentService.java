
package com.example.ticketbooking.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@Slf4j
public class PaymentService {

    private static final String MOCK_SIGNATURE = "BOOKIT_DEMO_PAYMENT";

    /**
     * Creates a simulated payment order.
     * No external payment gateway is contacted.
     */
    public String createRazorpayOrder(BigDecimal amount, String receipt) {

        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Invalid payment amount");
        }

        if (receipt == null || receipt.isBlank()) {
            throw new IllegalArgumentException("Invalid booking reference");
        }

        String mockOrderId = "MOCK_ORDER_" +
                UUID.randomUUID().toString().replace("-", "");

        log.info("Demo payment order created: {}", mockOrderId);

        return mockOrderId;
    }

    /**
     * Demo-only verification.
     * This is NOT secure payment verification and must never
     * be used for collecting real customer payments.
     */
    public boolean verifySignature(
            String orderId,
            String paymentId,
            String signature
    ) {

        if (orderId == null || paymentId == null || signature == null) {
            return false;
        }

        boolean validOrder = orderId.startsWith("MOCK_ORDER_");
        boolean validPayment = paymentId.startsWith("MOCK_PAYMENT_");
        boolean validSignature = MOCK_SIGNATURE.equals(signature);

        if (validOrder && validPayment && validSignature) {
            log.info("Demo payment verified for order: {}", orderId);
            return true;
        }

        log.warn("Demo payment verification failed for order: {}", orderId);
        return false;
    }
}
