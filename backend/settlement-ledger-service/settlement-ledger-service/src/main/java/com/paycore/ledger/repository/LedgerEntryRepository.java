package com.paycore.ledger.repository;

import com.paycore.ledger.domain.LedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.UUID;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, UUID> {

    List<LedgerEntry> findByMerchantIdOrderByCreatedAtDesc(String merchantId);

    @Query("""
        SELECT COALESCE(SUM(CASE WHEN e.entryType = 'CREDIT' THEN e.amountPaise ELSE -e.amountPaise END), 0)
        FROM LedgerEntry e
        WHERE e.accountName = :accountName
    """)
    Long calculateAccountBalancePaise(String accountName);
}
