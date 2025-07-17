-- WARNING: This schema is for context only and is not meant to be run as-is.
-- Table order and constraints may not be valid for execution.

-- TABLES

CREATE TABLE public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  email text NOT NULL UNIQUE,
  full_name text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  phone text,
  cpf text
);

CREATE TABLE public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE
);

CREATE TABLE public.user_roles (
  user_id uuid NOT NULL REFERENCES public.users(id),
  role_id uuid NOT NULL REFERENCES public.roles(id),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE public.sellers (
  id uuid PRIMARY KEY REFERENCES public.users(id),
  commission_rate numeric DEFAULT 0.1,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

CREATE TABLE public.clients (
  id uuid PRIMARY KEY REFERENCES public.users(id),
  seller_id uuid REFERENCES public.sellers(id),
  business_name text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

CREATE TABLE public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id),
  cep text NOT NULL,
  street text NOT NULL,
  number text NOT NULL,
  complement text,
  city text NOT NULL,
  state text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

CREATE TABLE public.modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text
);

CREATE TABLE public.client_modules (
  client_id uuid NOT NULL REFERENCES public.clients(id),
  module_id uuid NOT NULL REFERENCES public.modules(id),
  enabled boolean DEFAULT true,
  PRIMARY KEY (client_id, module_id)
);

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  active boolean DEFAULT true,
  monthly_fee numeric DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id),
  name text NOT NULL,
  description text,
  price numeric NOT NULL,
  image_url text,
  available boolean DEFAULT true,
  category text
);

CREATE TABLE public.customers (
  id uuid PRIMARY KEY REFERENCES public.users(id),
  client_id uuid NOT NULL REFERENCES public.clients(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- RLS POLICIES (for documentation)

-- users
-- SELECT: Users can see their own row, admins can see all users
-- INSERT: Only admins can insert users
-- (Two insert policies, both restrict to admin)

-- user_roles
-- SELECT: Users can see their own roles
-- INSERT: Only admins can insert user_roles

-- sellers
-- SELECT: Seller can see their own row, admins can see all sellers
-- INSERT: Only admins can insert sellers

-- clients
-- SELECT: Client can see their own row, their seller can see their row, admins can see all clients

-- client_modules
-- SELECT: Client can see their own modules, their seller can see their modules, admins can see all modules

-- modules
-- SELECT: All users can see modules

-- subscriptions
-- SELECT: Client can see their own subscriptions, their seller can see their subscriptions, admins can see all subscriptions

-- products
-- SELECT: Clients can see their own products, admins can see all

-- roles
-- SELECT: Any authenticated user can see roles

-- (No update/delete policies shown; add as needed)

-- END OF SCHEMA 