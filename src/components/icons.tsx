import type { SVGProps } from 'react';

export const Icons = {
  logo: (props: SVGProps<SVGSVGElement>) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <title>QwickAttend Logo</title>
      <path d="M7.5 10.5A5.5 5.5 0 1 1 13 16l-3.5 3.5" />
      <path d="m11 13 3 3" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
};
