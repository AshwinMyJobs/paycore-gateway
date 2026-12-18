import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { MerchantDashboard } from './pages/MerchantDashboard';

function App() {
  return (
    <BrowserRouter>
      {/* Top Navigation Bar */}
      <nav style={{ padding: '15px 30px', backgroundColor: '#1e293b', display: 'flex', gap: '20px' }}>
        <Link to="/checkout" style={{ color: '#fff', textDecoration: 'none', fontWeight: 'bold' }}>
          Customer Checkout
        </Link>
        <Link to="/dashboard" style={{ color: '#fff', textDecoration: 'none', fontWeight: 'bold' }}>
          Merchant Dashboard
        </Link>
      </nav>

      {/* Page Switcher */}
      <Routes>
        <Route path="/" element={<Navigate to="/checkout" replace />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/dashboard" element={<MerchantDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
