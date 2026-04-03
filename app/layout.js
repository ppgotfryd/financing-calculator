import './globals.css'

export const metadata = {
  title: 'Vendor Financing Calculator',
  description: 'Compare vendor-sponsored financing vs. upfront discount strategies',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
