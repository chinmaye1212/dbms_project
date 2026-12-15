export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  image_url: string;
  description: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  join_date: string;
}

export interface Order {
  id: number;
  customer_name: string;
  customer_email: string;
  total_amount: number;
  created_at: string;
  status: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
}

export interface Review {
  id: number;
  product_id: number;
  rating: number;
  comment: string;
  reviewer_name: string;
}

export interface TerminalLine {
  type: 'input' | 'output' | 'error' | 'success' | 'system';
  text: string;
}
