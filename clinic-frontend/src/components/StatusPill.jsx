const CLASS = {
  Pending: 'pill-pending',
  Confirmed: 'pill-confirmed',
  Cancelled: 'pill-cancelled',
};

export default function StatusPill({ status }) {
  return <span className={`pill ${CLASS[status] || 'pill-pending'}`}>{status}</span>;
}
