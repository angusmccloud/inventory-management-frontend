import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Recipes',
  description: "Your family's recipes.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
