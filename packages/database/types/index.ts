// Database types
export interface User {
  id: string;
  email: string;
  role: 'admin' | 'seller' | 'client' | 'customer';
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  seller_id: string;
  created_at: string;
  updated_at: string;
}

export interface Seller {
  id: string;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  client_id: string;
  name: string;
  description: string;
  price: number;
  image_url?: string;
  available: boolean;
  category: string;
}

export interface Customer {
  id: string; // user id
  client_id: string;
  created_at: string;
} 