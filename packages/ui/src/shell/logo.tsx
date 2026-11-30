/** Tilia mark: a stylised linden leaf. */
export const Logo = ({ className = "size-6" }: { className?: string }) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    viewBox="0 0 32 32"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M16 3.5c5.8 2.6 10.5 7.2 10.5 12.9 0 5.3-4.3 9.1-10.5 9.1S5.5 21.700 5.500 16.400C5.500 10.700 10.200 6.100 16 3.500Z"
      fill="var(--ui-primary)"
    />
    <path
      d="M16 9v19.500M16 15.500l-4.500-3.500M16 19.500l5-4"
      stroke="var(--ui-primary-foreground)"
      strokeLinecap="round"
      strokeWidth="1.600"
    />
  </svg>
);
