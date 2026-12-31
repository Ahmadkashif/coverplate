// Drawn for this product. All are decoration beside words, so they are hidden from screen readers.
export function Mark({ size = 28 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="2" width="24" height="28" rx="4.5" fill="var(--tape)" /><g fill="#fff"><rect x="10" y="8" width="3.4" height="8.5" rx=".8" /><rect x="18.6" y="8" width="3.4" height="8.5" rx=".8" /><path d="M12.4 24.6v-1.9a3.6 3.6 0 0 1 7.2 0v1.9z" /></g></svg>;
}
export function Brand() { return <span className="brand"><Mark /> Coverplate</span>; }
export function Tick() { return <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.500 10.500l4.300 4.300L16.500 5.500" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
export function Camera() { return <svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><path d="M2 5h4l2-3h6l2 3h4v13H2z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="11" cy="11" r="3.700" fill="none" stroke="currentColor" strokeWidth="2" /></svg>; }
