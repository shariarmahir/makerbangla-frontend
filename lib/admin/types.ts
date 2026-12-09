import type { Order } from "@/lib/order";
import type { ToneName } from "@/lib/tones";
import type { ManagedChallenge } from "@/lib/challenges/catalog";
import type { MakerProject } from "@/lib/maker-projects/types";

/** Employee permissions. Personal tasks, calendar and leave are available to every signed-in employee. */
export const sections = {
  orders: "Orders & invoices",
  products: "Products",
  promotions: "Promotions",
  learning: "Learning Hub",
  clients: "Clients, leads & email",
  finance: "Finance",
  chat: "Team chat",
  taskAssignment: "Create and assign tasks",
  documents: "Send invoices and quotations",
} as const;
export type Section = keyof typeof sections;

export type Role = "admin" | "staff";
/** `account` tells the two super admins apart ("admin" = developer, "owner" = shop owner); both use id "admin". */
export type User = { id: string; role: Role; name: string; title: string; email: string; photo?: string; access: Section[]; account?: "admin" | "owner" };

export type Sample = { sample?: true };

export const orderStatuses = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof orderStatuses)[number];
/** How each status reads on screen: website orders arrive as "New" and wait for the owner's approval. */
export const statusLabel: Record<OrderStatus, string> = { pending: "New", confirmed: "Approved", packed: "Packed", shipped: "On the way", delivered: "Delivered", cancelled: "Cancelled" };

/** Money received on an order and not yet refunded. It must be 0 before the order can be cancelled. */
export const moneyLeft = (o: Pick<DashOrder, "payments" | "refunds">) =>
  Math.max(0, o.payments.reduce((n, p) => n + p.amount, 0) - (o.refunds ?? []).reduce((n, r) => n + r.amount, 0));
/** Same rule as the backend: sample orders, new orders with no payment, and cancelled orders with no money left on them. */
export const canDeleteOrder = (o: DashOrder) => !!o.sample || (o.status === "pending" && !o.payments.length) || (o.status === "cancelled" && moneyLeft(o) === 0);
export const couriers = ["Pathao", "Steadfast", "RedX", "Sundarban", "SA Paribahan", "eCourier", "Own rider"] as const;
export type Payment = { amount: number; method: string; at: string; by?: string };
export type OrderRefund = { id: string; amount: number; method: string; reference: string; reason: string; at: string; by: string };
export type OrderJournalEntry = { kind: "assignment" | "tracking" | "document"; at: string; by: string; text: string };

export type DashOrder = Order &
  Sample & {
    status: OrderStatus;
    /** Money off the items subtotal (manual orders and invoices). `total` already has it taken off. */
    discount?: number;
    payments: Payment[];
    refunds?: OrderRefund[];
    history: { status: OrderStatus; at: string; by: string; note?: string }[];
    source: string;
    /** Who handles packing and dispatch: "admin" or an employee id. Set automatically on approval. */
    assignee?: string;
    courier?: { name: string; tracking?: string };
    cancelReason?: string;
    /** Internal notes, never shown to the customer. */
    notes?: { at: string; by: string; text: string }[];
    journal?: OrderJournalEntry[];
  };

export type Quote = Sample & {
  id: string;
  createdAt: string;
  customer: { name: string; phone: string; email?: string };
  lines: { name: string; qty: number; price: number }[];
  status: "draft" | "approved" | "sent" | "accepted";
  note?: string;
};

export const expenseCategories = ["Stock purchase", "Delivery", "Rent", "Salaries", "Marketing", "Utilities", "Packaging", "Other"] as const;
export type Expense = Sample & { id: string; date: string; category: (typeof expenseCategories)[number]; note: string; amount: number };

export const leadSources = ["facebook", "youtube", "google", "instagram", "whatsapp", "website", "referral"] as const;
export type LeadSource = (typeof leadSources)[number];
export const leadStatuses = ["new", "contacted", "qualified", "won", "lost"] as const;
export type Lead = Sample & {
  id: string;
  createdAt: string;
  name: string;
  email?: string;
  phone?: string;
  org?: string;
  source: LeadSource;
  country: string;
  status: (typeof leadStatuses)[number];
  approved: boolean;
  value?: number;
  note?: string;
};

export const taskStatuses = ["todo", "doing", "review", "done"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export const priorities = ["low", "normal", "important", "emergency"] as const;
export type Task = Sample & {
  id: string;
  createdAt: string;
  createdBy: string;
  title: string;
  detail?: string;
  priority: (typeof priorities)[number];
  status: TaskStatus;
  assignee: string; // "admin" or an employee id
  due?: string; // yyyy-mm-dd
  submission?: string;
  /** Tasks given to someone else wait for them to accept or decline (with a reason). */
  response?: "pending" | "accepted" | "declined";
  declineReason?: string;
  /** Optional link to the order the task is about. */
  orderId?: string;
};

export const noteColors = ["yellow", "blue", "navy", "coral", "sky"] as const;
export const noteKinds = ["note", "reminder", "meeting"] as const;
export type Note = Sample & { id: string; owner: string; date: string; time?: string; title: string; color: (typeof noteColors)[number]; pinned: boolean; kind?: (typeof noteKinds)[number]; audience?: string; daily?: boolean };
export type DocumentKind = "invoice" | "quotation" | "receipt" | "challan";
export type DocumentPaper = "letter" | "a4" | "thermal";

export type Leave = Sample & { id: string; employeeId: string; from: string; to: string; reason: string; status: "pending" | "approved" | "rejected"; createdAt: string };

export type Message = { id: string; from: string; name: string; text: string; at: string };

export type Employee = Sample & {
  id: string;
  username: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
  photo?: string;
  access: Section[];
  passwordHash: string;
  /** Bumped on password change or reset so older sessions stop working. */
  sessionVersion: number;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
};

export type Promo = {
  id: string;
  label: string;
  words: [string, string];
  title: string;
  text: string;
  price: number;
  oldPrice?: number;
  href: string;
  /** Media id of an uploaded image, or a public path. */
  image: string;
  tone: ToneName;
  active: boolean;
};

export type CatalogItem = {
  slug: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  oldPrice?: number;
  stock: number;
  isNew?: boolean;
  summary: string;
  image: string;
  active: boolean;
};

/** One day of first-party, cookieless traffic counts. No IPs or identifiers are stored. */
export type DayVisits = { views: number; visits: number; returning: number; sources: Record<string, number>; countries: Record<string, number> };

/** Website contact-form messages. New ones wait for approval (spam check) before the team replies. */
export const contactTopics = ["Order & delivery", "Product question", "Bulk or lab quotation", "Project help", "Other"] as const;
export const contactStatuses = ["new", "approved", "replied", "spam", "archived"] as const;
export type Contact = Sample & {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone?: string;
  topic: (typeof contactTopics)[number];
  message: string;
  status: (typeof contactStatuses)[number];
  replies: { at: string; by: string; text: string; sent: boolean }[];
};

/** Customer reviews from the website. Only approved, non-sample reviews are ever shown on the store. */
export type Review = Sample & {
  id: string;
  createdAt: string;
  name: string;
  /** e.g. "EEE student, UAP" */
  role?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  status: "pending" | "approved" | "hidden";
  /** Public reply from MakerBangla. */
  reply?: string;
};

/** Outgoing email log. `sent` is false when the message was handed to the user's mail app instead. */
export type MailLog = Sample & { id: string; at: string; by: string; to: string; subject: string; text: string; sent: boolean; ref?: string };

export type Activity = { id: string; at: string; who: string; text: string };

/** Super admin profile. The first password comes from `admin-account.ts`; a changed one is stored (hashed) here. */
export type Profile = { name: string; title: string; photo?: string; passwordHash?: string; sessionVersion?: number };

export type Db = {
  version: 1;
  profile: Profile;
  /** The shop owner's super admin profile (OWNER_EMAIL account); `profile` belongs to the ADMIN_EMAIL account. */
  ownerProfile?: Profile;
  /** Delivery fees set in Settings (built-in store only; the backend keeps its own). Missing = the defaults in lib/site.ts. */
  deliveryFees?: Partial<Record<"inside-dhaka" | "outside-dhaka" | "pickup", number>>;
  employees: Employee[];
  orders: DashOrder[];
  quotes: Quote[];
  expenses: Expense[];
  leads: Lead[];
  tasks: Task[];
  notes: Note[];
  leaves: Leave[];
  messages: Message[];
  promos: Promo[];
  challenges: ManagedChallenge[];
  /** Built-in team challenges the owner deleted (edited ones are stored in `challenges` under the same slug). */
  removedChallenges: string[];
  /** Maker projects created or edited in the dashboard; an entry overrides the imported project with the same slug. */
  projects: MakerProject[];
  /** Imported maker projects the owner deleted. */
  removedProjects: string[];
  products: CatalogItem[];
  visits: Record<string, DayVisits>;
  sampleVisits: Record<string, DayVisits>;
  activity: Activity[];
  contacts: Contact[];
  mails: MailLog[];
  reviews: Review[];
};
