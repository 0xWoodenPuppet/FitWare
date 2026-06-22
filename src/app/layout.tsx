import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FitWARE — Gym Management Dashboard',
  description:
    'FitWARE helps small gyms cut no-shows and lapsed renewals without hiring extra staff.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
