# gym-ecom-web

The customer storefront for the gym supplements store. React 19 + Vite + Tailwind CSS 4 + shadcn/ui, TanStack Query, React Router. Talks to `gym-ecom-api`.

## Setup

```bash
yarn install
cp .env.example .env   # VITE_API_URL, VITE_STORE_NAME
yarn dev               # http://localhost:5174
yarn build             # type-check + production build
yarn lint
```

The API must allow this origin: `CORS_ORIGINS` in `gym-ecom-api/.env` includes `http://localhost:5174`.

## Pages

| Path | Page |
| --- | --- |
| `/` | Home: hero, categories, featured products, new arrivals, brands |
| `/products` | All products with search, category, brand, flavour, price and in-stock filters, sorting, pagination. Filters live in the URL |
| `/categories/:slug` | A category: breadcrumb, subcategories, and the products assigned to it |
| `/brands`, `/brands/:slug` | All brands; one brand's products |
| `/products/:slug` | Product: gallery, size and flavour choice, price, stock status, quantity, add to cart, buy now, key features, description |
| `/cart` | Cart with live prices and per-item problems (price changed, not enough stock, out of stock, unavailable) |
| `/checkout` | Sign in or sign up by phone, then the order summary. Address, payment and placing the order come with the orders feature |
| `/login` | Log in or sign up by phone |
| `/account` | Profile (name, phone, email), photo, log out |

## How it works

- **Guest cart.** A guest's cart is kept in `localStorage` (`gymstore.cart`) and checked against the live catalog with `POST /api/cart/preview`. After logging in or signing up it is merged into the account cart (`POST /api/cart/merge`) and removed from the browser. Signed-in customers use the server cart. `src/lib/cart.tsx` hides the difference behind `useCart()`.
- **Checkout by phone.** `POST /api/auth/check-phone` decides between asking for the password (known number) or a name and password (new number). See `src/components/phone-auth-form.tsx`.
- **Session.** The refresh token is an httpOnly cookie (`user_rt`) set by the API in cookie mode (`X-Auth-Mode: cookie`); the access token is kept in memory only, and a 401 triggers one refresh and retry. Refreshes are serialized across tabs, because the API treats a reused refresh token as theft.
- **Stock counts are never shown**, only in stock or out of stock.

## Structure

```
src/
  App.tsx                 routes
  main.tsx                providers: React Query, auth, cart, toasts
  lib/
    api.ts                fetch client, cookie session, refresh-on-401
    endpoints.ts          typed API calls (catalogApi, authApi, cartApi)
    auth.tsx              <AuthProvider>, useAuth() in auth-context.ts
    cart.tsx              <CartProvider>: guest vs account cart, merge on login; useCart() in cart-context.ts
    guest-cart.ts         the localStorage cart
    types.ts, format.ts
  components/             layout, product card/listing, cart line, phone sign-in form, ui/ (shadcn)
  pages/                  one file per page
```
