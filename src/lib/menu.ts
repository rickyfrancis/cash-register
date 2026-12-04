import type { Cents } from './money';

export type FoodIcon =
  | 'pizza'
  | 'roll'
  | 'pasta'
  | 'cup'
  | 'bottle'
  | 'fries'
  | 'wings'
  | 'icecream'
  | 'churros'
  | 'popcorn'
  | 'salad'
  | 'strips'
  | 'bag'
  | 'box';

export type Category = 'bakery' | 'pizza' | 'pasta' | 'drink' | 'side' | 'chicken' | 'salad' | 'dessert' | 'menu' | 'sharing';

export interface MenuItem {
  id: string;
  /** Kept short (16 characters at most) so a receipt line fits a phone screen. */
  name: string;
  price: Cents;
  category: Category;
  icon: FoodIcon;
  /** Colour of the part of the icon that tells variants apart (the topping, the drink, the sauce). */
  tint?: string;
  /** The most one customer plausibly orders. */
  maxQty: number;
  /** What a set menu contains. */
  includes?: string;
}

/**
 * The shop's menu. Prices are what a German snack bar or delivery place charges in 2026,
 * with the usual endings (,90 ,50 ,49 ,99).
 */
export const MENU: MenuItem[] = [
  { id: 'broetchen', name: 'Brötchen', price: 45, category: 'bakery', icon: 'roll', maxQty: 10 },
  { id: 'filled-broetchen', name: 'Filled Brötchen', price: 345, category: 'bakery', icon: 'roll', tint: '#6cc070', maxQty: 4 },

  { id: 'pizza-margherita', name: 'Pizza Margherita', price: 890, category: 'pizza', icon: 'pizza', tint: '#4caf6a', maxQty: 6 },
  { id: 'pizza-salami', name: 'Pizza Salami', price: 1050, category: 'pizza', icon: 'pizza', tint: '#d6423a', maxQty: 6 },
  { id: 'pizza-funghi', name: 'Pizza Funghi', price: 1090, category: 'pizza', icon: 'pizza', tint: '#b89a7a', maxQty: 6 },
  { id: 'pizza-tonno', name: 'Pizza Tonno', price: 1150, category: 'pizza', icon: 'pizza', tint: '#f08f86', maxQty: 6 },

  { id: 'pasta-napoli', name: 'Pasta Napoli', price: 850, category: 'pasta', icon: 'pasta', tint: '#e0483e', maxQty: 4 },
  { id: 'pasta-bolognese', name: 'Pasta Bolognese', price: 1090, category: 'pasta', icon: 'pasta', tint: '#a8432c', maxQty: 4 },
  { id: 'pasta-carbonara', name: 'Pasta Carbonara', price: 1190, category: 'pasta', icon: 'pasta', tint: '#fff1c2', maxQty: 4 },

  { id: 'cola', name: 'Cola', price: 280, category: 'drink', icon: 'cup', tint: '#e0483e', maxQty: 6 },
  { id: 'water', name: 'Water', price: 220, category: 'drink', icon: 'bottle', tint: '#8fd9f2', maxQty: 6 },
  { id: 'apfelschorle', name: 'Apfelschorle', price: 320, category: 'drink', icon: 'bottle', tint: '#f2c94c', maxQty: 6 },
  { id: 'cola-1l', name: 'Cola 1 l', price: 450, category: 'drink', icon: 'bottle', tint: '#6b3f2a', maxQty: 3 },

  { id: 'fries', name: 'Fries', price: 350, category: 'side', icon: 'fries', maxQty: 5 },
  { id: 'pommes-rot-weiss', name: 'Pommes rot-weiß', price: 420, category: 'side', icon: 'fries', tint: '#e0483e', maxQty: 5 },

  { id: 'wings-6', name: 'Wings (6)', price: 649, category: 'chicken', icon: 'wings', maxQty: 4 },
  { id: 'wings-12', name: 'Wings (12)', price: 1199, category: 'chicken', icon: 'wings', maxQty: 4 },
  { id: 'chicken-popcorn', name: 'Chicken popcorn', price: 549, category: 'chicken', icon: 'popcorn', maxQty: 4 },
  { id: 'chicken-strips', name: 'Chicken strips', price: 699, category: 'chicken', icon: 'strips', maxQty: 4 },

  { id: 'side-salad', name: 'Side salad', price: 450, category: 'salad', icon: 'salad', maxQty: 3 },
  { id: 'mixed-salad', name: 'Mixed salad', price: 790, category: 'salad', icon: 'salad', tint: '#e0483e', maxQty: 3 },
  { id: 'chicken-salad', name: 'Chicken salad', price: 995, category: 'salad', icon: 'salad', tint: '#e8a04a', maxQty: 3 },

  { id: 'ice-cream', name: 'Ice cream scoop', price: 180, category: 'dessert', icon: 'icecream', tint: '#ff9fb4', maxQty: 6 },
  { id: 'sundae', name: 'Sundae', price: 595, category: 'dessert', icon: 'icecream', tint: '#fff1c2', maxQty: 4 },
  { id: 'churros', name: 'Churros', price: 490, category: 'dessert', icon: 'churros', maxQty: 4 },

  { id: 'pizza-menu', name: 'Pizza menu', price: 1090, category: 'menu', icon: 'bag', tint: '#ffd65a', maxQty: 4, includes: 'Pizza Margherita and a drink' },
  { id: 'pasta-menu', name: 'Pasta menu', price: 1490, category: 'menu', icon: 'bag', tint: '#6cc070', maxQty: 4, includes: 'Pasta, side salad and a drink' },
  { id: 'wings-menu', name: 'Wings menu', price: 1099, category: 'menu', icon: 'bag', tint: '#ff8a3d', maxQty: 4, includes: '6 wings, fries and a drink' },
  { id: 'strips-menu', name: 'Strips menu', price: 1149, category: 'menu', icon: 'bag', tint: '#e0483e', maxQty: 4, includes: 'Chicken strips, fries and a drink' },
  { id: 'popcorn-menu', name: 'Popcorn menu', price: 999, category: 'menu', icon: 'bag', tint: '#7c5cff', maxQty: 4, includes: 'Chicken popcorn, fries and a drink' },
  { id: 'kids-menu', name: 'Kids menu', price: 749, category: 'menu', icon: 'bag', tint: '#ff9fb4', maxQty: 4, includes: 'Chicken popcorn, fries, a drink and ice cream' },

  { id: 'family-menu', name: 'Family menu', price: 3490, category: 'sharing', icon: 'box', tint: '#e0483e', maxQty: 3, includes: '2 pizzas, 12 wings, fries and a 1 l cola' },
  { id: 'party-box', name: 'Party box', price: 3990, category: 'sharing', icon: 'box', tint: '#7c5cff', maxQty: 4, includes: '24 wings, 10 strips and 2 fries' },
];

export const menuItem = (id: string): MenuItem => {
  const item = MENU.find((m) => m.id === id);
  if (!item) throw new Error(`Unknown menu item: ${id}`);
  return item;
};

export interface OrderLine {
  item: MenuItem;
  qty: number;
  /** qty × price. */
  total: Cents;
}

export const orderLine = (item: MenuItem, qty: number): OrderLine => ({ item, qty, total: item.price * qty });

export const orderTotal = (order: OrderLine[]): Cents => order.reduce((sum, line) => sum + line.total, 0);
