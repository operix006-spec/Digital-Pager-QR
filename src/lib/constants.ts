import type { MenuCatalogItem, OrderItem, OrderStatus, OrderStatusMeta } from "@/types/order";

export const BRAND = {
  name: "CAFE PAGER",
  tagline: "Digital QR Customer Notification System",
  demoLabel: "Counter Demo Station",
} as const;

export const DISPLAY_COPY = {
  scanPrompt: "Scan to Track Your Order",
  waitingHeadline: "Ready for next customer",
  waitingSubtext:
    "When a new order is placed at the counter, its scannable QR code will appear here automatically.",
} as const;

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  new: {
    status: "new",
    label: "New",
    shortLabel: "New",
    customerHeadline: "Order linked & received.",
    customerSubtext: "Your drinks are in the queue and will start brewing shortly.",
    stepIndex: 0,
  },
  preparing: {
    status: "preparing",
    label: "Preparing",
    shortLabel: "Preparing",
    customerHeadline: "Your order is being prepared.",
    customerSubtext: "Your order is almost ready. We will update you right here.",
    stepIndex: 1,
  },
  ready: {
    status: "ready",
    label: "Ready",
    shortLabel: "Ready",
    customerHeadline: "Your order is ready!",
    customerSubtext: "Please collect it from the counter.",
    stepIndex: 2,
  },
  completed: {
    status: "completed",
    label: "Picked Up",
    shortLabel: "Completed",
    customerHeadline: "Order picked up.",
    customerSubtext: "Thank you for visiting. Enjoy your coffee.",
    stepIndex: 3,
  },
};

export const CUSTOMER_PROGRESS_STEPS: ReadonlyArray<{
  status: OrderStatus;
  label: string;
}> = [
  { status: "new", label: "Received" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready" },
];

export const CAFE_MENU: ReadonlyArray<MenuCatalogItem> = [
  {
    id: "iced-latte",
    name: "Iced Latte",
    category: "Cold Coffee",
    subtitle: "Double espresso over cold milk & ice",
    prepMinutes: 3,
  },
  {
    id: "spanish-latte",
    name: "Spanish Latte",
    category: "Signature",
    subtitle: "Espresso textured with sweetened condensed milk",
    prepMinutes: 4,
  },
  {
    id: "flat-white",
    name: "Flat White",
    category: "Espresso",
    subtitle: "Velvety microfoam over double ristretto",
    prepMinutes: 3,
  },
  {
    id: "cortado",
    name: "Cortado",
    category: "Espresso",
    subtitle: "Equal parts rich espresso and warm milk",
    prepMinutes: 2,
  },
  {
    id: "cold-brew",
    name: "Cold Brew",
    category: "Cold Coffee",
    subtitle: "18-hour slow-steeped single origin",
    prepMinutes: 2,
  },
  {
    id: "v60-pour-over",
    name: "V60 Pour Over",
    category: "Signature",
    subtitle: "Hand-brewed Ethiopian washed roast",
    prepMinutes: 5,
  },
  {
    id: "iced-matcha",
    name: "Iced Matcha Latte",
    category: "Signature",
    subtitle: "Ceremonial Uji matcha & cold oat milk",
    prepMinutes: 3,
  },
  {
    id: "almond-croissant",
    name: "Almond Croissant",
    category: "Pastry",
    subtitle: "Twice-baked butter pastry with frangipane",
    prepMinutes: 1,
  },
];

export const SAMPLE_DEMO_ORDER: Readonly<{
  orderNumber: number;
  items: OrderItem[];
}> = {
  orderNumber: 1042,
  items: [
    { name: "Iced Latte", quantity: 1 },
    { name: "Spanish Latte", quantity: 1 },
  ],
};

export const STATION_LINKS = [
  {
    href: "/cashier",
    label: "Cashier",
    role: "Counter POS",
    description: "Build orders, issue unique QR tokens, and send them to the customer screen.",
  },
  {
    href: "/display",
    label: "Customer Display",
    role: "Counter Screen",
    description: "Auto-updating screen showing the active order's scannable QR code.",
  },
  {
    href: "/barista",
    label: "Barista",
    role: "Prep Queue",
    description: "Move live orders from New to Preparing to Ready in one tap.",
  },
] as const;
