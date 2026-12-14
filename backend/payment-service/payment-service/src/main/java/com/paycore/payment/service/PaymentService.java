package com.paycore.payment.service;

import com.paycore.payment.domain.OutboxEvent;
import com.paycore.payment.domain.Payment;
import com.paycore.payment.domain.PaymentStatus;
import com.paycore.payment.dto.PaymentRequest;
import com.paycore.payment.dto.PaymentResponse;
import com.paycore.payment.exception.IdempotencyConflictException;
import com.paycore.payment.repository.OutboxEventRepository;
import com.paycore.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final StringRedisTemplate redisTemplate;

    public PaymentResponse processPayment(String idempotencyKey, PaymentRequest request) {
        String requestHash = computeSha256(request);
        String redisKey = "idem:payment:" + idempotencyKey;

        // 1. Check DB first for an already completed/persisted payment with this key
        var existing = paymentRepository.findByIdempotencyKey(idempotencyKey);
        if (existing.isPresent()) {
            return verifyAndReturnExisting(existing.get(), requestHash);
        }

        // 2. Acquire short-lived Redis lock (SETNX) to block concurrent double-clicks
        Boolean acquired = redisTemplate.opsForValue()
                .setIfAbsent(redisKey, "IN_FLIGHT", Duration.ofSeconds(30));

        if (Boolean.FALSE.equals(acquired)) {
            throw new IdempotencyConflictException("Payment request with this Idempotency-Key is currently processing.");
        }

        try {
            return executeAtomicPayment(idempotencyKey, requestHash, request);
        } catch (DataIntegrityViolationException ex) {
            // Race condition fallback: another thread committed first -> return existing record safely
            Payment committed = paymentRepository.findByIdempotencyKey(idempotencyKey)
                    .orElseThrow(() -> ex);
            return verifyAndReturnExisting(committed, requestHash);
        } finally {
            redisTemplate.delete(redisKey);
        }
    }

    @Transactional
    protected PaymentResponse executeAtomicPayment(String idempotencyKey, String requestHash, PaymentRequest req) {
        UUID paymentId = UUID.randomUUID();
        String simulatedPspRef = "PSP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        Payment payment = Payment.builder()
                .id(paymentId)
                .idempotencyKey(idempotencyKey)
                .requestHash(requestHash)
                .merchantId(req.merchantId())
                .amountPaise(req.amountPaise())
                .currency(req.currency().toUpperCase())
                .paymentMethod(req.paymentMethod().toUpperCase())
                .status(PaymentStatus.CAPTURED)
                .pspReferenceId(simulatedPspRef)
                .build();

        paymentRepository.save(payment);

        // Write Transactional Outbox event in the EXACT SAME DB transaction
        String eventJson = """
                {"paymentId":"%s","merchantId":"%s","amountPaise":%d,"currency":"%s","status":"CAPTURED"}
                """.formatted(paymentId, req.merchantId(), req.amountPaise(), req.currency().toUpperCase()).trim();

        OutboxEvent outbox = OutboxEvent.builder()
                .id(UUID.randomUUID())
                .aggregateType("PAYMENT")
                .aggregateId(paymentId)
                .eventType("PAYMENT_CAPTURED")
                .payload(eventJson)
                .published(false)
                .build();

        outboxEventRepository.save(outbox);

        return PaymentResponse.from(payment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentsByMerchant(String merchantId) {
        return paymentRepository.findByMerchantIdOrderByCreatedAtDesc(merchantId)
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    @Transactional
    public PaymentResponse refundPayment(UUID paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + paymentId));

        if (payment.getStatus() != PaymentStatus.CAPTURED) {
            throw new IllegalArgumentException("Only CAPTURED payments can be refunded. Current status: " + payment.getStatus());
        }

        payment.setStatus(PaymentStatus.REFUNDED);
        paymentRepository.save(payment); // Triggers JPA @Version optimistic lock check!

        OutboxEvent refundOutbox = OutboxEvent.builder()
                .id(UUID.randomUUID())
                .aggregateType("PAYMENT")
                .aggregateId(payment.getId())
                .eventType("PAYMENT_REFUNDED")
                .payload("""
                        {"paymentId":"%s","merchantId":"%s","amountPaise":%d,"status":"REFUNDED"}
                        """.formatted(payment.getId(), payment.getMerchantId(), payment.getAmountPaise()).trim())
                .published(false)
                .build();

        outboxEventRepository.save(refundOutbox);

        return PaymentResponse.from(payment);
    }

    private PaymentResponse verifyAndReturnExisting(Payment existing, String incomingHash) {
        if (!existing.getRequestHash().equals(incomingHash)) {
            throw new IdempotencyConflictException(
                    "Idempotency-Key already used with different request payload.");
        }
        return PaymentResponse.from(existing);
    }

    private String computeSha256(PaymentRequest req) {
        try {
            String raw = req.merchantId() + "|" + req.amountPaise() + "|" +
                    req.currency().toUpperCase() + "|" + req.paymentMethod().toUpperCase();
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute request hash", e);
        }
    }
}
