package com.paycore.ledger.controller;

import com.paycore.ledger.domain.LedgerEntry;
import com.paycore.ledger.repository.LedgerEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/ledger")
@CrossOrigin(origins = "http://localhost:5173")
@RequiredArgsConstructor
public class LedgerController {

    private final LedgerEntryRepository ledgerEntryRepository;

    @GetMapping("/balance")
    public Map<String, Object> getMerchantBalance(
            @RequestParam(defaultValue = "MERCH-ACME-01") String merchantId) {
        String accountName = "MERCHANT_PAYABLE:" + merchantId;
        Long balancePaise = ledgerEntryRepository.calculateAccountBalancePaise(accountName);
        return Map.of(
                "merchantId", merchantId,
                "accountName", accountName,
                "availableBalancePaise", balancePaise,
                "availableBalanceInr", balancePaise / 100.0
        );
    }

    @GetMapping("/entries")
    public List<LedgerEntry> getEntries(
            @RequestParam(defaultValue = "MERCH-ACME-01") String merchantId) {
        return ledgerEntryRepository.findByMerchantIdOrderByCreatedAtDesc(merchantId);
    }
}
