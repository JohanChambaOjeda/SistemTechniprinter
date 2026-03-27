export type Role = 'ADMIN' | 'GESTOR' | 'CLIENTE';

export interface User {
  id:         number;
  name:       string;
  email:      string;
  role:       Role;
  created_at: string;
}

export interface Product {
  id:          number;
  sku:         string;
  name:        string;
  description: string | null;
  brand_id:    number | null;
  category_id: number | null;
  brand:       string | null;
  category:    string | null;
  price:       number;
  stock:       number;
  min_stock:   number;
  image_url:   string | null;
  is_active:   number;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  id:           number;
  product_id:   number;
  product_name: string;
  sku:          string;
  quantity:     number;
  unit_price:   number;
  subtotal:     number;
}

export interface Order {
  id:               number;
  user_id:          number;
  client_name:      string;
  client_email:     string;
  status:           OrderStatus;
  total:            number;
  shipping_address: string | null;
  notes:            string | null;
  created_at:       string;
  items?:           OrderItem[];
}

export interface Invoice {
  id:               number;
  order_id:         number;
  invoice_number:   string;
  file_path:        string;
  uploaded_by:      number;
  uploaded_by_name: string;
  sent_at:          string | null;
  created_at:       string;
}
