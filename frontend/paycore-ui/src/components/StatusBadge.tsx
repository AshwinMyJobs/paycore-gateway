interface StatusBadgeProps {
  status: 'CAPTURED' | 'PENDING' | 'FAILED' | 'REFUNDED';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const colors = {
    CAPTURED: { bg: '#dcfce7', text: '#166534' },
    PENDING: { bg: '#fef9c3', text: '#854d0e' },
    FAILED: { bg: '#fee2e2', text: '#991b1b' },
    REFUNDED: { bg: '#e0e7ff', text: '#3730a3' },
  };

  const style = colors[status];

  return (
    <span
      style={{
        backgroundColor: style.bg,
        color: style.text,
        padding: '4px 10px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 'bold',
      }}
    >
      {status}
    </span>
  );
}
