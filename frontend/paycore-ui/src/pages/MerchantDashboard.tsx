import { useState, useEffect } from 'react';
import { StatusBadge } from '../components/StatusBadge';

interface PaymentTransaction {
  id: string;
  amountPaise: number;
  paymentMethod: 'CARD' | 'UPI';
  status: 'CAPTURED' | 'PENDING' | 'FAILED' | 'REFUNDED';
  createdAt: string;
}

export function MerchantDashboard() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [balanceInr, setBalanceInr] = useState<number>(0);
  const [selectedMerchant, setSelectedMerchant] = useState('MERCH-AMAZON-01');



  useEffect(() => {
    setIsLoading(true);
    fetch(`http://localhost:8080/api/v1/payments?merchantId=${selectedMerchant}`)
      .then((res) => res.json())
      .then((data) => {
        setTransactions(data);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));

    fetchBalance();
  }, [selectedMerchant]);


  const fetchBalance = () => {
    fetch(`http://localhost:8081/api/v1/ledger/balance?merchantId=${selectedMerchant}`)
      .then((res) => res.json())
      .then((data) => setBalanceInr(data.availableBalanceInr ?? 0));
  };



  const handleRefund = async (transactionId: string) => {
    const res = await fetch(`http://localhost:8080/api/v1/payments/${transactionId}/refund`, {
      method: 'POST',
    });
    if (res.ok) {
      setTransactions((prev) =>
        prev.map((txn) => (txn.id === transactionId ? { ...txn, status: 'REFUNDED' } : txn))
      );
    }
  };

  if (isLoading) {
    return <p style={{ textAlign: 'center', marginTop: '40px' }}>Loading transactions...</p>;
  }

  return (
    <div style={{ maxWidth: '850px', margin: '40px auto', fontFamily: 'sans-serif' }}>
      <h2>Merchant Dashboard (MERCH-ACME-01)</h2>
      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="tenant-select" style={{ marginRight: '10px', fontWeight: 'bold' }}>
          Select Tenant:
        </label>
        <select
          id="tenant-select"
          value={selectedMerchant}
          onChange={(e) => setSelectedMerchant(e.target.value)}
          style={{ padding: '6px 12px', borderRadius: '6px' }}
        >
          <option value="MERCH-AMAZON-01">Amazon (MERCH-AMAZON-01)</option>
          <option value="MERCH-FLIPKART-01">Flipkart (MERCH-FLIPKART-01)</option>
          <option value="MERCH-SWIGGY-01">Swiggy (MERCH-SWIGGY-01)</option>
        </select>
      </div>

      <div
        style={{
          padding: '12px 16px',
          backgroundColor: '#ecfdf5',
          color: '#064e3b',
          border: '1px solid #10b981',
          borderRadius: '8px',
          marginBottom: '20px',
        }}
      >
        <strong>Available Ledger Balance (Net of 2% Fee):</strong> ₹{balanceInr.toFixed(2)}
      </div>


      <table border={1} cellPadding={10} style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6', color: '#111827', textAlign: 'left' }}>
            <th>Transaction ID</th>
            <th>Amount (₹)</th>
            <th>Method</th>
            <th>Status</th>
            <th>Timestamp</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((txn) => (
            <tr key={txn.id}>
              <td>{txn.id}</td>
              <td>₹{(txn.amountPaise / 100).toFixed(2)}</td>
              <td>{txn.paymentMethod}</td>
              <td><StatusBadge status={txn.status} /></td>
              <td>{new Date(txn.createdAt).toLocaleString()}</td>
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
