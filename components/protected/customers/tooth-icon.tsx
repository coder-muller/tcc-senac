import type { LucideProps } from "lucide-react"

export function ToothIcon({ className, ...props }: LucideProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      {...props}
    >
      <path d="M9.2 4.6C10 3.5 11 3 12 3s2 .5 2.8 1.6C15.8 6 17 8.1 17 10.4c0 2.5-.6 5.4-1.2 7.3-.4 1.3-1.5 2.3-2.8 2.3h-2c-1.3 0-2.4-1-2.8-2.3C7.6 15.8 7 12.9 7 10.4c0-2.3 1.2-4.4 2.2-5.8Z" />
    </svg>
  )
}
