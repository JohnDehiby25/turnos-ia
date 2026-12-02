import { Brush, Scissors, Sparkles, type LucideIcon } from 'lucide-react'

export interface ServiceVisual {
  image: string | null
  icon: LucideIcon
}

const VISUALS: Record<string, ServiceVisual> = {
  Mechas: { image: '/servicios/mechas.svg', icon: Sparkles },
  Cepillado: { image: '/servicios/cepillado.svg', icon: Brush },
  Detalle: { image: '/servicios/detalle.svg', icon: Scissors },
}

const FALLBACK: ServiceVisual = { image: null, icon: Scissors }

export function serviceVisual(name: string): ServiceVisual {
  return VISUALS[name] ?? FALLBACK
}

const priceFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export function formatPrice(price: number | null): string {
  return price === null ? 'Precio por confirmar' : priceFormatter.format(price)
}
