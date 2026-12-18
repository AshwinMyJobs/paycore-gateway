CREATE TABLE processed_events (
    event_key VARCHAR(128) PRIMARY KEY,
    payment_id UUID NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE ledger_entries (
    id UUID PRIMARY KEY,
    payment_id UUID NOT NULL,
    merchant_id VARCHAR(64) NOT NULL,
    account_name VARCHAR(64) NOT NULL,
    entry_type VARCHAR(10) NOT NULL,
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
    description VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ledger_merchant_id ON ledger_entries(merchant_id);
CREATE INDEX idx_ledger_payment_id ON ledger_entries(payment_id);
