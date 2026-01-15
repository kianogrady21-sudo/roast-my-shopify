import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Roast My Shopify Store | AI Store Roaster',
  description: 'Get your Shopify store roasted by AI. Find out why nobody is buying.',
  themeColor: '#06b6d4',
  openGraph: { title: '🛒 Roast My Shopify Store', description: 'Get your store roasted by AI.', type: 'website' },
  twitter: { card: 'summary_large_image', title: '🛒 Roast My Shopify Store', description: 'Find out why nobody is buying.' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🛒</text></svg>" /></head>
      <body className="min-h-screen bg-[#0a0a0a] text-white antialiased">{children}</body>
    </html>
  )
}
