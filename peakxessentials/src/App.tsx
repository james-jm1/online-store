import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import type { Currency } from './types/product'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { Collection } from './pages/Collection'
import { ProductDetail } from './pages/ProductDetail'
import { Disclosure } from './pages/Disclosure'
import './App.css'
function Storefront() {
  const [currency, setCurrency] = useState<Currency>('KES')
  return (
    <div id="top">
      <Navbar currency={currency} onCurrencyChange={setCurrency} />
      <Routes>
        <Route path="/" element={<Home currency={currency} />} />
        <Route path="/category/:category" element={<Collection currency={currency} />} />
        <Route path="/product/:slug" element={<ProductDetail currency={currency} />} />
        <Route path="/disclosure" element={<Disclosure />} />
        <Route path="*" element={<Disclosure />} />
      </Routes>
      <Footer />
    </div>
  )
}
function App() {
  return (
    <BrowserRouter>
      <Storefront />
    </BrowserRouter>
  )
}
export default App
