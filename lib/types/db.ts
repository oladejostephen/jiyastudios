// Hand-typed mirrors of the Supabase schema. Keep in sync with supabase/migrations.

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed" | "no_show";
export type RoomType = "photography" | "podcast" | "content";
export type StaffRole = "photographer" | "videographer" | "editor" | "engineer" | "assistant" | "manager";
export type EquipmentStatus = "available" | "in_use" | "maintenance" | "lost";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "void";
export type PaymentMethod = "cash" | "transfer" | "paystack" | "pos" | "other";

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  capacity: number;
  hourly_rate: number | null;
  active: boolean;
  created_at: string;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  room_type: RoomType;
  duration_minutes: number;
  price: number;
  deposit_amount: number;
  image_url: string | null;
  active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Client {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  instagram: string | null;
  birthday: string | null;
  tags: string[];
  notes: string | null;
  created_at: string;
}

export interface Staff {
  id: string;
  user_id: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: StaffRole;
  active: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  client_id: string;
  service_id: string;
  room_id: string;
  start_at: string;
  end_at: string;
  status: BookingStatus;
  total_amount: number;
  deposit_amount: number;
  deposit_paid: boolean;
  deposit_paid_at: string | null;
  paystack_reference: string | null;
  notes: string | null;
  created_at: string;
}

export interface BookingExpanded extends Booking {
  client?: Client;
  service?: Service;
  room?: Room;
}

export interface StaffAssignment {
  id: string;
  booking_id: string;
  staff_id: string;
  role: StaffRole;
}

export interface Equipment {
  id: string;
  name: string;
  category: string | null;
  serial: string | null;
  status: EquipmentStatus;
  notes: string | null;
  created_at: string;
}

export interface EquipmentCheckout {
  id: string;
  equipment_id: string;
  booking_id: string | null;
  checked_out_to_staff_id: string | null;
  checked_out_at: string;
  checked_in_at: string | null;
  condition_notes: string | null;
}

export interface Invoice {
  id: string;
  number: string;
  booking_id: string | null;
  client_id: string;
  status: InvoiceStatus;
  issued_at: string;
  due_at: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amount_paid: number;
  notes: string | null;
  created_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface Payment {
  id: string;
  invoice_id: string | null;
  booking_id: string | null;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  paid_at: string;
  notes: string | null;
}

export interface Expense {
  id: string;
  category: string;
  description: string | null;
  amount: number;
  spent_on: string;
  vendor: string | null;
  receipt_url: string | null;
  paid_by: string | null;
  created_at: string;
}
