package com.paycore.payment.service;

import com.paycore.payment.domain.OutboxEvent;
import com.paycore.payment.repository.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxPublisher {

    private static final String TOPIC = "payment-events";

    private final OutboxEventRepository outboxEventRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;

    @Scheduled(fixedDelay = 2000)
    @Transactional
    public void publishPendingEvents() {
        List<OutboxEvent> batch = outboxEventRepository.findTop50ByPublishedFalseOrderByCreatedAtAsc();
        if (batch.isEmpty()) {
            return;
        }

        for (OutboxEvent event : batch) {
            try {
                // Partition by aggregateId (paymentId) so CAPTURED always precedes REFUNDED in Kafka
                kafkaTemplate.send(TOPIC, event.getAggregateId().toString(), event.getPayload()).get();
                event.setPublished(true);
                outboxEventRepository.save(event);
                log.info("Published outbox event {} [type={}] to Kafka topic '{}'",
                        event.getId(), event.getEventType(), TOPIC);
            } catch (Exception ex) {
                log.error("Failed to publish outbox event {}, will retry on next poll", event.getId(), ex);
                break; // Preserve strict ordering; retry from this event on next cycle
            }
        }
    }
}
