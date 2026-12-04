import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFoundPage({ what = 'page' }: { what?: string }) {
  return (
    <div className="flex flex-col items-start gap-5 py-16">
      <p className="text-[104px] leading-[0.9] font-extralight tracking-[-0.091em] text-ember sm:text-[152px]">404</p>
      <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">We couldn't find that {what}</h1>
      <p className="text-muted-foreground">It may have been moved or is no longer available.</p>
      <Button asChild size="lg">
        <Link to="/products">Browse products</Link>
      </Button>
    </div>
  )
}
