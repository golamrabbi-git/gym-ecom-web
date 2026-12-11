import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, ChevronDown, LogOut, MapPin, Menu, Package, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { useCart } from '@/lib/cart-context'
import { catalogApi } from '@/lib/endpoints'
import { ANNOUNCEMENT, STORE_NAME, displayPhone, initials } from '@/lib/format'
import type { CategoryNode } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

// design.md: a slim black announcement strip, then a white sticky header with the logo,
// 14px nav links and line-art utility icons. The cart count is a small orange badge.

const ICON = 'size-5 stroke-[1.5]'

function AnnouncementBar() {
  if (!ANNOUNCEMENT) return null
  return <div className="bg-graphite px-5 py-2 text-center text-[11px] tracking-[0.01em] text-white">{ANNOUNCEMENT}</div>
}

function Logo() {
  return (
    <Link to="/" className="text-[18px] font-semibold tracking-[-0.04em] whitespace-nowrap text-inkwell uppercase">
      {STORE_NAME}
    </Link>
  )
}

function SearchBar({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/products?q=${encodeURIComponent(term)}` : '/products')
    onDone()
  }
  return (
    <div className="border-t border-border">
      <form onSubmit={submit} role="search" className="page flex items-center gap-3 py-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onDone()}
            placeholder="Search protein, creatine, brands…"
            aria-label="Search products"
            autoFocus
            className="h-12 w-full rounded-[30px] border border-graphite bg-transparent pr-5 pl-12 text-[16px] tracking-[-0.022em] outline-none placeholder:text-muted-foreground focus-visible:border-apricot focus-visible:ring-3 focus-visible:ring-apricot/30"
          />
        </div>
        <Button type="submit" size="lg" className="hidden sm:inline-flex">
          Search
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={onDone} aria-label="Close search">
          <X className={ICON} />
        </Button>
      </form>
    </div>
  )
}

function useTopCategories() {
  const { data } = useQuery({ queryKey: ['categories', 'tree'], queryFn: catalogApi.categoryTree, staleTime: 5 * 60_000 })
  return data?.categories ?? []
}

function CartButton() {
  const { count } = useCart()
  return (
    <Button variant="ghost" size="icon" asChild className="relative">
      <Link to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
        <ShoppingBag className={ICON} />
        {count > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-tangerine px-1 text-[9px] font-semibold text-white tabular-nums">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </Link>
    </Button>
  )
}

function AccountMenuItem({ to, icon, label, badge }: { to: string; icon: React.ReactNode; label: string; badge?: string }) {
  return (
    <DropdownMenuItem
      asChild
      className="group gap-3 rounded-[12px] px-3 py-2.5 text-[14px] text-graphite focus:bg-accent focus:text-graphite [&_svg]:size-4 [&_svg]:stroke-[1.5]"
    >
      <Link to={to}>
        {icon}
        <span className="flex-1">{label}</span>
        {badge && <span className="rounded-full bg-tangerine px-2 py-0.5 text-[11px] font-medium text-graphite tabular-nums">{badge}</span>}
        <ArrowUpRight className="text-muted-foreground opacity-0 transition-all duration-200 group-focus:rotate-45 group-focus:opacity-100" />
      </Link>
    </DropdownMenuItem>
  )
}

function AccountButton() {
  const { status, user, logout } = useAuth()
  const { count } = useCart()
  if (status !== 'authenticated' || !user) {
    return (
      <Button variant="ghost" size="icon" asChild disabled={status === 'loading'}>
        <Link to="/login" aria-label="Log in">
          <UserIcon className={ICON} />
        </Link>
      </Button>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Your account">
          <Avatar className="size-7">
            {user.avatar && <AvatarImage src={user.avatar} alt="" />}
            <AvatarFallback className="text-[11px]">{initials(user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-72 rounded-[20px] border border-border bg-white p-2 ring-0 duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] data-[side=bottom]:slide-in-from-top-2 motion-reduce:animate-none"
      >
        {/* Who is logged in */}
        <DropdownMenuLabel className="flex items-center gap-3 rounded-[14px] bg-muted p-3">
          <Avatar className="size-11 border-2 border-white">
            {user.avatar && <AvatarImage src={user.avatar} alt="" />}
            <AvatarFallback className="bg-ember text-[13px] text-graphite">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-medium tracking-[-0.02em] text-inkwell">{user.name}</span>
            <span className="truncate text-[12px] font-normal text-muted-foreground tabular-nums">{displayPhone(user.phone)}</span>
          </span>
        </DropdownMenuLabel>

        <div className="flex flex-col gap-0.5 py-2">
          <AccountMenuItem to="/account" icon={<UserIcon />} label="My account" />
          <AccountMenuItem to="/cart" icon={<ShoppingBag />} label="Cart" badge={count > 0 ? String(count) : undefined} />
          <AccountMenuItem to="/account/orders" icon={<Package />} label="My orders" />
          <AccountMenuItem to="/account/addresses" icon={<MapPin />} label="My addresses" />
        </div>

        <DropdownMenuSeparator className="mx-1 bg-border" />
        <DropdownMenuItem
          onClick={logout}
          className="mt-1 gap-3 rounded-[12px] px-3 py-2.5 text-[14px] text-muted-foreground focus:bg-accent focus:text-graphite [&_svg]:size-4 [&_svg]:stroke-[1.5]"
        >
          <LogOut /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'whitespace-nowrap text-[14px] tracking-[-0.019em] text-inkwell decoration-apricot decoration-[1.5px] underline-offset-[6px] hover:underline',
    isActive && 'underline decoration-ember',
  )

/** Every category with its depth, parents before children, for the menus. */
const flattenTree = (nodes: CategoryNode[], depth = 0): { node: CategoryNode; depth: number }[] =>
  nodes.flatMap((node) => [{ node, depth }, ...flattenTree(node.children, depth + 1)])

/**
 * One "Categories" entry in the header instead of a link per category, so the bar stays the
 * same however many categories there are. The panel lists the whole tree in columns and
 * scrolls when it is long.
 */
// Hover timing: a short delay before opening so passing the pointer across the header
// doesn't flash the menu, and a longer one before closing so the pointer can cross the
// gap between "Categories" and the panel.
const HOVER_OPEN_MS = 80
const HOVER_CLOSE_MS = 180

function CategoriesMenu() {
  const categories = useTopCategories()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const openedByHover = useRef(false)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const active = pathname.startsWith('/categories/')
  if (categories.length === 0) return null

  // Mouse only: touch and pen keep tap-to-open, and the keyboard keeps Enter / Space / arrows.
  const isMouse = (e: React.PointerEvent) => e.pointerType === 'mouse'
  const hoverOpen = (e: React.PointerEvent) => {
    if (!isMouse(e)) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      openedByHover.current = true
      setOpen(true)
    }, HOVER_OPEN_MS)
  }
  const hoverClose = (e: React.PointerEvent) => {
    if (!isMouse(e)) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(false), HOVER_CLOSE_MS)
  }
  const keepOpen = (e: React.PointerEvent) => {
    if (isMouse(e)) window.clearTimeout(timer.current)
  }

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        window.clearTimeout(timer.current)
        if (next) openedByHover.current = false
        setOpen(next)
      }}
      modal={false}
    >
      <DropdownMenuTrigger
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
        // With a mouse the menu follows hover, so a click on the trigger mustn't toggle it shut.
        onPointerDown={(e) => {
          if (isMouse(e)) e.preventDefault()
        }}
        className={cn(
          'flex items-center gap-1 whitespace-nowrap text-[14px] tracking-[-0.019em] text-inkwell outline-none decoration-apricot decoration-[1.5px] underline-offset-[6px] hover:underline focus-visible:underline',
          (active || open) && 'underline decoration-ember',
        )}
      >
        Categories
        <ChevronDown className={cn('size-4 stroke-[1.5] transition-transform duration-300', open && 'rotate-180')} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={14}
        onPointerEnter={keepOpen}
        onPointerLeave={hoverClose}
        // A hover-opened menu shouldn't pull focus back to the trigger when it closes.
        onCloseAutoFocus={(e) => {
          if (openedByHover.current) e.preventDefault()
        }}
        className="max-h-[min(70vh,560px)] w-[min(620px,calc(100vw-40px))] overflow-y-auto rounded-[10px] border border-graphite p-3 ring-0 duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] data-[side=bottom]:slide-in-from-top-3 data-open:zoom-in-[0.98] data-closed:zoom-out-[0.98] motion-reduce:animate-none"
      >
        <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
          {categories.map((top) => (
            <div key={top.id} className="flex flex-col">
              <DropdownMenuItem asChild className="rounded-[8px] px-3 py-2">
                <Link
                  to={`/categories/${top.slug}`}
                  className={cn('text-[16px] font-medium tracking-[-0.022em]', pathname === `/categories/${top.slug}` && 'text-ember')}
                >
                  {top.title}
                </Link>
              </DropdownMenuItem>
              {flattenTree(top.children, 1).map(({ node, depth }) => (
                <DropdownMenuItem key={node.id} asChild className="rounded-[8px] py-1.5 pr-3">
                  <Link
                    to={`/categories/${node.slug}`}
                    style={{ paddingLeft: `${12 + depth * 12}px` }}
                    className={cn('text-[14px] text-muted-foreground', pathname === `/categories/${node.slug}` && 'text-ember')}
                  >
                    {node.title}
                  </Link>
                </DropdownMenuItem>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 border-t border-border px-1 pt-3">
          <Button asChild size="sm">
            <Link to="/products">Shop all products</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/brands">Browse brands</Link>
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  const [showCategories, setShowCategories] = useState(false)
  const categories = useTopCategories()
  const close = () => setOpen(false)
  const item = 'border-b border-border py-3 text-[20px] font-light tracking-[-0.031em] text-inkwell'
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open menu">
          <Menu className={ICON} />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{STORE_NAME}</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col px-4 pb-6" aria-label="Shop">
          <NavLink to="/products" end onClick={close} className={({ isActive }) => cn(item, isActive && 'text-ember')}>
            Shop all
          </NavLink>
          {categories.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowCategories((s) => !s)}
                aria-expanded={showCategories}
                className={cn(item, 'flex items-center justify-between text-left')}
              >
                Categories
                <ChevronDown className={cn('size-5 stroke-[1.5] transition-transform', showCategories && 'rotate-180')} />
              </button>
              {showCategories && (
                <div className="flex flex-col border-b border-border py-2">
                  {flattenTree(categories).map(({ node, depth }) => (
                    <NavLink
                      key={node.id}
                      to={`/categories/${node.slug}`}
                      onClick={close}
                      style={{ paddingLeft: `${depth * 16}px` }}
                      className={({ isActive }) =>
                        cn(
                          'py-2',
                          depth === 0 ? 'text-[16px] text-inkwell' : 'text-[14px] text-muted-foreground',
                          isActive && 'text-ember',
                        )
                      }
                    >
                      {node.title}
                    </NavLink>
                  ))}
                </div>
              )}
            </>
          )}
          <NavLink to="/brands" onClick={close} className={({ isActive }) => cn(item, isActive && 'text-ember')}>
            Brands
          </NavLink>
        </nav>
      </SheetContent>
    </Sheet>
  )
}

function Header() {
  const [searching, setSearching] = useState(false)
  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="page flex h-16 items-center gap-6">
        <MobileMenu />
        <Logo />
        <nav aria-label="Shop" className="hidden items-center gap-7 lg:flex">
          <NavLink to="/products" end className={navLink}>
            Shop all
          </NavLink>
          <CategoriesMenu />
          <NavLink to="/brands" className={navLink}>
            Brands
          </NavLink>
        </nav>
        <div className="-mr-2 ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setSearching((s) => !s)} aria-expanded={searching} aria-label="Search">
            <Search className={ICON} />
          </Button>
          <AccountButton />
          <CartButton />
        </div>
      </div>
      {searching && <SearchBar onDone={() => setSearching(false)} />}
    </header>
  )
}

const YEAR = new Date().getFullYear()

function FooterColumn({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[12px] text-white/60">{title}</span>
      {links.map((l) => (
        <Link key={l.to} to={l.to} className="w-fit text-[14px] text-white decoration-apricot underline-offset-4 hover:underline">
          {l.label}
        </Link>
      ))}
    </div>
  )
}

function Footer() {
  return (
    <footer className="mt-20 bg-inkwell text-white">
      <div className="page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <span className="text-[32px] leading-[1.08] font-light tracking-[-0.042em]">{STORE_NAME}</span>
          <p className="max-w-sm text-[14px] text-white/70">
            Protein, creatine and supplements for your training, delivered across Bangladesh.
          </p>
        </div>
        <FooterColumn
          title="Shop"
          links={[
            { to: '/products', label: 'All products' },
            { to: '/brands', label: 'Brands' },
          ]}
        />
        <FooterColumn
          title="Your account"
          links={[
            { to: '/account', label: 'My account' },
            { to: '/cart', label: 'Cart' },
          ]}
        />
      </div>
      <div className="page border-t border-white/10 py-5 text-[12px] text-white/50">
        © {YEAR} {STORE_NAME}
      </div>
    </footer>
  )
}

export function SiteLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <AnnouncementBar />
      <Header />
      <main className="page flex-1 pt-8">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  )
}
