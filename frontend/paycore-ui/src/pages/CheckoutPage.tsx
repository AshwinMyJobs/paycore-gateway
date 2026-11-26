import { useState, FormEvent } from 'react';

export function CheckoutPage() {
  const [paymentType, setPaymentType] = useState<'CARD' | 'UPI'>('CARD');
  const [cardNumber, setCardNumber] = useState('');
  const [upiId, setUpiId] = useState('');
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handlePayment = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setStatusMessage('');

    setTimeout(() => {
      setIsSubmitting(false);
      setStatusMessage(`Payment via ${paymentType} CAPTURED! (Key: ${idempotencyKey})`);
    }, 1000);
  };

  return (
    <div style={{ maxWidth: '400px', margin: '40px auto', fontFamily: 'sans-serif' }}>
      <h2>PayCore Checkout</h2>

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

