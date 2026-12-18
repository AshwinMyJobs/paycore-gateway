import { useState, FormEvent } from 'react';

export function CheckoutPage() {
  const [paymentType, setPaymentType] = useState<'CARD' | 'UPI'>('CARD');
  const [cardNumber, setCardNumber] = useState('');
  const [upiId, setUpiId] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handlePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setStatusMessage('');

    try {
      const response = await fetch('http://localhost:8080/api/v1/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          merchantId: 'MERCH-ACME-01',
          amountPaise: 149900,
          currency: 'INR',
          paymentMethod: paymentType,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Payment failed');
      }

      setStatusMessage(`Payment ${data.status}! ID: ${data.id} (PSP: ${data.pspReferenceId})`);
      setIdempotencyKey(crypto.randomUUID());
    } catch (err: any) {
      setStatusMessage(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '40px auto', fontFamily: 'sans-serif' }}>
      <h2>PayCore Checkout (₹1,499.00)</h2>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button type="button" onClick={() => setPaymentType('CARD')}>
          Card
        </button>
        <button type="button" onClick={() => setPaymentType('UPI')}>
          UPI
        </button>
      </div>

      <form onSubmit={handlePayment}>
        {paymentType === 'CARD' ? (
          <div>
            <input
              type="text"
              placeholder="Enter Card Number"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              required
            />
          </div>
        ) : (
          <div>
            <input
              type="text"
              placeholder="Enter UPI ID (e.g. ashwin@okicici)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              required
            />
          </div>
        )}

        <button type="submit" disabled={isSubmitting} style={{ marginTop: '15px' }}>
          {isSubmitting ? 'Processing...' : 'Pay Now'}
        </button>
      </form>

      {statusMessage && <p style={{ color: 'green', marginTop: '15px' }}>{statusMessage}</p>}
    </div>
  );
}
