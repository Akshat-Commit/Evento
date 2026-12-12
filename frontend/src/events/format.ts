// How event details are written on screen. Dates and times use the viewer's own time zone.

const dateFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })

export const formatEventDate = (iso: string): string => dateFormat.format(new Date(iso))
export const formatEventTime = (iso: string): string => timeFormat.format(new Date(iso))

/** "₹1,500" for whole rupees, "₹499.50" when there are paise. */
export function formatPrice(rupees: number): string {
  const digits = Number.isInteger(rupees) ? 0 : 2
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(rupees)
}

/** "Sold out", "1 seat left" or "42 seats left". */
export function formatSeatsLeft(seats: number): string {
  if (seats <= 0) return 'Sold out'
  return `${seats} ${seats === 1 ? 'seat' : 'seats'} left`
}

export const formatCategory = (category: string): string => category.charAt(0).toUpperCase() + category.slice(1)
