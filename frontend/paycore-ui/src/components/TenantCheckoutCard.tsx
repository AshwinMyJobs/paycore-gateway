import { useState, FormEvent } from 'react';

interface TenantCheckoutCardProps {
  tenantName: string;
  merchantId: string;
  apiKey: string;
  amountPaise: number;
  accentColor: string;
}

export function TenantCheckoutCard({
  tenantName,
  merchantId,
  apiKey,
  amountPaise,
  accentColor,
}: TenantCheckoutCardProps) {
  const [paymentType, setPaymentType] = useState<'CARD' | 'UPI'>('CARD');
  const [paymentDetail, setPaymentDetail] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handlePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setStatusMessage('');
    setIsError(false);

    try {
      const response = await fetch('http://localhost:8080/api/v1/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
          'X-API-Key': apiKey,
        },
        body: JSON.stringify({
          merchantId,
          amountPaise,
          currency: 'INR',
          paymentMethod: paymentType,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}`);
      }

      setStatusMessage(`Captured! ID: ${data.id.slice(0, 8)}...`);
      setIdempotencyKey(crypto.randomUUID());
    } catch (err: any) {
      setIsError(true);
      setStatusMessage(`Failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        flex: 1,
        minWidth: '280px',
        border: `2px solid ${accentColor}`,
        borderRadius: '12px',
        padding: '20px',
        backgroundColor: '#ffffff',
        color: '#111827',
        boxShadow: '0 4px 6px rgba(0,0,0,0.08)',
      }}
    >
      <div style={{ borderBottom: `2px solid ${accentColor}`, paddingBottom: '10px', marginBottom: '15px' }}>
        <h3 style={{ margin: 0, color: accentColor }}>{tenantName} Checkout</h3>
        <small style={{ color: '#4b5563' }}>
          Tenant: <code>{merchantId}</code> | Amount: <strong>₹{(amountPaise / 100).toFixed(2)}</strong>
        </small>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
        <button
          type="button"
          onClick={() => setPaymentType('CARD')}
          style={{
            flex: 1,
            padding: '6px',
            backgroundColor: paymentType === 'CARD' ? accentColor : '#e5e7eb',
            color: paymentType === 'CARD' ? '#ffffff' : '#111827',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Card
        </button>
        <button
          type="button"
          onClick={() => setPaymentType('UPI')}
          style={{
            flex: 1,
            padding: '6px',
            backgroundColor: paymentType === 'UPI' ? accentColor : '#e5e7eb',
            color: paymentType === 'UPI' ? '#ffffff' : '#111827',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          UPI
        </button>
      </div>

      <form onSubmit={handlePayment}>
        <input
          type="text"
          placeholder={paymentType === 'CARD' ? 'Enter Card Number' : 'Enter UPI ID (e.g. user@okicici)'}
          value={paymentDetail}
          onChange={(e) => setPaymentDetail(e.target.value)}
          required
          style={{
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
            borderRadius: '6px',
            border: '1px solid #d1d5db',
            marginBottom: '12px',
          }}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: accentColor,
            color: '#ffffff',
            fontWeight: 'bold',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          {isSubmitting ? 'Processing...' : `Pay ₹${(amountPaise / 100).toFixed(2)}`}
        </button>
      </form>

      {statusMessage && (
        <p style={{ color: isError ? '#dc2626' : '#15803d', fontSize: '13px', marginTop: '12px', marginBottom: 0 }}>
          {statusMessage}
        </p>
      )}
    </div>
  );
}
