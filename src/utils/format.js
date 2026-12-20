export function formatPrice(amount, currency = '৳') {
  const num = Number(amount || 0);
  return `${currency}${num.toLocaleString('en-US')}`;
}

export function isStoreCurrentlyOpen(settings = {}) {
  const override = settings.isOpenOverride || 'auto';
  if (override === 'open') return { open: true, label: 'Open Now' };
  if (override === 'closed') return { open: false, label: 'Closed Now' };

  // Compute current time in Dhaka (UTC+6)
  const now = new Date();
  const dhakaParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false
  }).formatToParts(now);

  const weekday = dhakaParts.find((p) => p.type === 'weekday')?.value || '';
  const hour = Number(dhakaParts.find((p) => p.type === 'hour')?.value || 12);
  const minute = Number(dhakaParts.find((p) => p.type === 'minute')?.value || 0);
  const totalMinutes = hour * 60 + minute;

  const isFriday = weekday === 'Fri';
  const openMin = isFriday ? 14 * 60 : 11 * 60;
  const closeMin = 23 * 60;
  const open = totalMinutes >= openMin && totalMinutes < closeMin;

  return {
    open,
    label: open ? 'Open Now • Till 11 PM' : isFriday ? 'Opens 2:00 PM (Fri)' : 'Opens 11:00 AM'
  };
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso.endsWith('Z') ? iso : `${iso}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export const STOCK_IMAGE_GALLERY = [
  { label: 'Tender Beef Pizza', url: '/images/pizza-tender-beef.jpg' },
  { label: 'Sausage Carnival Pizza', url: '/images/pizza-sausage-carnival.jpg' },
  { label: 'Cheese Volcano Burger', url: '/images/burger-cheese-volcano.jpg' },
  { label: 'Tongue Slayer Burger', url: '/images/burger-tongue-slayer.jpg' },
  { label: 'Set Menu / Platter', url: '/images/platter-set-menu.jpg' },
  { label: 'Combo Feast Board', url: '/images/combo-feast.jpg' },
  { label: 'Glazed Wings & Fries', url: '/images/sides-wings.jpg' },
  { label: 'Oreo Chocolate Shake', url: '/images/drink-oreo.svg' },
  { label: 'Mint Lime Cooler', url: '/images/drink-mint.svg' },
  { label: 'PizzaBurg Feast Spread', url: '/images/hero-feast.jpg' }
];
