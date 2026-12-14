package com.paycore.payment.dto;

import com.paycore.payment.domain.Payment;
import com.paycore.payment.domain.PaymentStatus;
import java.time.Instant;
import java.util.UUID;

public record PaymentResponse(
        UUID id,
        String merchantId,
        Long amountPaise,
        String currency,
        String paymentMethod,
        PaymentStatus status,
        String pspReferenceId,
        Instant createdAt
) {
    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(
                p.getId(),
                p.getMerchantId(),
                p.getAmountPaise(),
                p.getCurrency(),
                p.getPaymentMethod(),
                p.getStatus(),
                p.getPspReferenceId(),
                p.getCreatedAt()
        );
    }
}