import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import type { Currency } from './types/product'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { Collection } from './pages/Collection'
import { ProductDetail } from './pages/ProductDetail'
import { Disclosure } from './pages/Disclosure'
import { NotFound } from './pages/NotFound'
import { Journal, JournalArticle } from './pages/Journal'
import './App.css'
const Admin = lazy(() => import('./pages/Admin').then((module) => ({ default: module.Admin })))
function PublicStorefront() {
  const [currency, setCurrency] = useState<Currency>('KES')
  return (
    <div id="top">
      <Navbar currency={currency} onCurrencyChange={setCurrency} />
      <Routes>
        <Route path="/" element={<Home currency={currency} />} />
        <Route path="/category/:category" element={<Collection currency={currency} />} />
        <Route path="/product/:slug" element={<ProductDetail currency={currency} />} />
        <Route path="/disclosure" element={<Disclosure />} />
        <Route path="/journal" element={<Journal />} />
        <Route path="/journal/:slug" element={<JournalArticle />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </div>
  )
}
function App() {
  const configuredAdminPath = import.meta.env.VITE_ADMIN_PATH?.trim() || '/studio-pxe-manage'
  const adminPath = `/${configuredAdminPath.split('/').filter(Boolean).join('/')}`
  return (
    <BrowserRouter>
      <Routes>
        <Route path={adminPath} element={<Suspense fallback={null}><Admin /></Suspense>} />
        <Route path="*" element={<PublicStorefront />} />
      </Routes>
    </BrowserRouter>
  )
}
export default App
