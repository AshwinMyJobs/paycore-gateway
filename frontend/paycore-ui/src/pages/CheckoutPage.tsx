import { TenantCheckoutCard } from '../components/TenantCheckoutCard';

const TENANTS = [
  {
    tenantName: 'Amazon',
    merchantId: 'MERCH-AMAZON-01',
    apiKey: 'pk_live_amazon',
    amountPaise: 249900,
    accentColor: '#d97706',
  },
  {
    tenantName: 'Flipkart',
    merchantId: 'MERCH-FLIPKART-01',
    apiKey: 'pk_live_flipkart',
    amountPaise: 149900,
    accentColor: '#2563eb',
  },
  {
    tenantName: 'Swiggy',
    merchantId: 'MERCH-SWIGGY-01',
    apiKey: 'pk_live_swiggy',
    amountPaise: 45000,
    accentColor: '#ea580c',
  },
];

export function CheckoutPage() {
  return (
    <div style={{ maxWidth: '1050px', margin: '40px auto', padding: '0 20px', fontFamily: 'sans-serif' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '8px' }}>PayCore Multi-Tenant Checkout Simulator</h2>
      <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: '30px' }}>
        Each merchant tenant sends its own <code>X-API-Key</code>, <code>merchantId</code>, and unique <code>Idempotency-Key</code>.
      </p>

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        {TENANTS.map((tenant) => (
          <TenantCheckoutCard key={tenant.merchantId} {...tenant} />
        ))}
      </div>
    </div>
  );
}
