import { createBrowserRouter, RouterProvider } from 'react-router'
import { SiteLayout } from '@/components/layout/site-layout'
import { AccountPage } from '@/pages/account-page'
import { AddressesPage } from '@/pages/addresses-page'
import { BrandPage } from '@/pages/brand-page'
import { BrandsPage } from '@/pages/brands-page'
import { CartPage } from '@/pages/cart-page'
import { CategoryPage } from '@/pages/category-page'
import { CheckoutPage } from '@/pages/checkout-page'
import { HomePage } from '@/pages/home-page'
import { LoginPage } from '@/pages/login-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { OrderPage } from '@/pages/order-page'
import { OrdersPage } from '@/pages/orders-page'
import { ProductPage } from '@/pages/product-page'
import { ProductsPage } from '@/pages/products-page'

const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'products/:slug', element: <ProductPage /> },
      { path: 'categories/:slug', element: <CategoryPage /> },
      { path: 'brands', element: <BrandsPage /> },
      { path: 'brands/:slug', element: <BrandPage /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'checkout', element: <CheckoutPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'account', element: <AccountPage /> },
      { path: 'account/orders', element: <OrdersPage /> },
      { path: 'account/addresses', element: <AddressesPage /> },
      { path: 'account/orders/:number', element: <OrderPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
