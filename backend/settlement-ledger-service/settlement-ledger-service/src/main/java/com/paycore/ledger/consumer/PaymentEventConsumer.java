package com.paycore.ledger.consumer;

import com.paycore.ledger.domain.LedgerEntry;
import com.paycore.ledger.domain.ProcessedEvent;
import com.paycore.ledger.repository.LedgerEntryRepository;
import com.paycore.ledger.repository.ProcessedEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentEventConsumer {

    private final ProcessedEventRepository processedEventRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final JsonMapper jsonMapper;

    @KafkaListener(topics = "payment-events", groupId = "settlement-ledger-group")
    @Transactional
    public void onPaymentEvent(String payload) {
        JsonNode node = jsonMapper.readTree(payload);
        UUID paymentId = UUID.fromString(node.get("paymentId").asText());
        String merchantId = node.get("merchantId").asText();
        long amountPaise = node.get("amountPaise").asLong();
        String status = node.get("status").asText();

        String eventKey = paymentId + ":" + status;

        // 1. Consumer Idempotency Check: ignore duplicate Kafka redeliveries
        if (processedEventRepository.existsById(eventKey)) {
            log.info("Skipping already processed Kafka event: {}", eventKey);
            return;
        }

        // 2. Record double-entry accounting rows (2% PayCore fee, 98% Merchant Payable)
        long feePaise = Math.round(amountPaise * 0.02);
        long merchantNetPaise = amountPaise - feePaise;

        if ("CAPTURED".equals(status)) {
            ledgerEntryRepository.saveAll(List.of(
                    LedgerEntry.builder()
                            .id(UUID.randomUUID()).paymentId(paymentId).merchantId(merchantId)
                            .accountName("GATEWAY_ESCROW")
                            .entryType("DEBIT").amountPaise(amountPaise)
                            .description("Funds received in PayCore escrow").build(),
                    LedgerEntry.builder()
                            .id(UUID.randomUUID()).paymentId(paymentId).merchantId(merchantId)
                            .accountName("MERCHANT_PAYABLE:" + merchantId)
                            .entryType("CREDIT").amountPaise(merchantNetPaise)
                            .description("Net merchant payout (98%)").build(),
                    LedgerEntry.builder()
                            .id(UUID.randomUUID()).paymentId(paymentId).merchantId(merchantId)
                            .accountName("PAYCORE_FEE_REVENUE")
                            .entryType("CREDIT").amountPaise(feePaise)
                            .description("PayCore gateway fee (2%)").build()
            ));
            log.info("Recorded CAPTURED double-entry ledger for payment {} (Net Merchant: {} paise, Fee: {} paise)",
                    paymentId, merchantNetPaise, feePaise);

        } else if ("REFUNDED".equals(status)) {
            ledgerEntryRepository.saveAll(List.of(
                    LedgerEntry.builder()
                            .id(UUID.randomUUID()).paymentId(paymentId).merchantId(merchantId)
                            .accountName("MERCHANT_PAYABLE:" + merchantId)
                            .entryType("DEBIT").amountPaise(merchantNetPaise)
                            .description("Reversal of merchant payable on refund").build(),
                    LedgerEntry.builder()
                            .id(UUID.randomUUID()).paymentId(paymentId).merchantId(merchantId)
                            .accountName("PAYCORE_FEE_REVENUE")
                            .entryType("DEBIT").amountPaise(feePaise)
                            .description("Reversal of gateway fee on refund").build(),
                    LedgerEntry.builder()
                            .id(UUID.randomUUID()).paymentId(paymentId).merchantId(merchantId)
                            .accountName("GATEWAY_ESCROW")
                            .entryType("CREDIT").amountPaise(amountPaise)
                            .description("Funds returned from escrow to customer").build()
            ));
            log.info("Recorded REFUNDED reversal ledger entries for payment {}", paymentId);
        }

        // 3. Mark event as processed inside the EXACT SAME DB transaction
        processedEventRepository.save(ProcessedEvent.builder()
                .eventKey(eventKey)
                .paymentId(paymentId)
                .eventType("PAYMENT_" + status)
                .build());
    }
}
