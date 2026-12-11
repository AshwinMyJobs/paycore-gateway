import { useState, useEffect } from 'react';
import { StatusBadge } from '../components/StatusBadge';


interface PaymentTransaction {
  id: string;
  amount: number;
  paymentType: 'CARD' | 'UPI';
  status: 'CAPTURED' | 'PENDING' | 'FAILED' | 'REFUNDED';
  createdAt: string;
}

export function MerchantDashboard() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulating an API call to GET /api/v1/payments
    setTimeout(() => {
      setTransactions([
        { id: 'PAY-1001', amount: 1499.00, paymentType: 'CARD', status: 'CAPTURED', createdAt: '2026-11-26 19:30' },
        { id: 'PAY-1002', amount: 450.00, paymentType: 'UPI', status: 'PENDING', createdAt: '2026-11-26 19:45' },
        { id: 'PAY-1003', amount: 2999.00, paymentType: 'CARD', status: 'FAILED', createdAt: '2026-11-26 19:55' },
      ]);
      setIsLoading(false);
    }, 800);
  }, []);

  const handleRefund = (transactionId: string) => {
    setTransactions((prevTransactions) =>
      prevTransactions.map((txn) =>
        txn.id === transactionId ? { ...txn, status: 'REFUNDED' } : txn
      )
    );
  };


  if (isLoading) {
    return <p style={{ textAlign: 'center', marginTop: '40px' }}>Loading transactions...</p>;
  }

  return (
    <div style={{ maxWidth: '800px', margin: '40px auto', fontFamily: 'sans-serif' }}>
      <h2>Merchant Dashboard</h2>

      <table border={1} cellPadding={10} style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6', textAlign: 'left' }}>
            <th>Transaction ID</th>
            <th>Amount (₹)</th>
            <th>Method</th>
            <th>Status</th>
            <th>Timestamp</th>
            <th>Timestamp</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((txn) => (
            <tr key={txn.id}>
              <td>{txn.id}</td>
              <td>₹{txn.amount.toFixed(2)}</td>
              <td>{txn.paymentType}</td>
              <td><StatusBadge status={txn.status} /></td>
              <td>{txn.createdAt}</td>
              <td>
                {txn.status === 'CAPTURED' && (
                  <button
                    type="button"
                    onClick={() => handleRefund(txn.id)}
                    style={{ padding: '4px 10px', cursor: 'pointer' }}
                  >
                    Refund
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

