import { MenuItem } from './types';

export const seedMenuItems: MenuItem[] = [
  {
    id: 'biryani',
    name: 'Biryani',
    price: 230,
    category: 'meals',
    image:
      'https://images.pexels.com/photos/36652961/pexels-photo-36652961/free-photo-of-delicious-indian-biryani-with-sides-on-wooden-board.jpeg?auto=compress&cs=tinysrgb&w=600',
    emoji: '🍛',
    status: 'made_to_order',
    prepTimeMin: 15,
  },
  {
    id: 'pasta',
    name: 'Pasta',
    price: 200,
    category: 'meals',
    image:
      'https://images.pexels.com/photos/1438672/pexels-photo-1438672.jpeg?auto=compress&cs=tinysrgb&w=600',
    emoji: '🍝',
    status: 'made_to_order',
    prepTimeMin: 12,
  },
  {
    id: 'macaroni',
    name: 'Macaroni',
    price: 200,
    category: 'meals',
    image:
      'https://images.pexels.com/photos/34363091/pexels-photo-34363091.jpeg?auto=compress&cs=tinysrgb&w=600',
    emoji: '🧀',
    status: 'made_to_order',
    prepTimeMin: 10,
  },
  {
    id: 'samosa',
    name: 'Samosa',
    price: 50,
    category: 'snacks',
    image:
      'https://images.pexels.com/photos/36170557/pexels-photo-36170557/free-photo-of-delicious-samosas-on-a-wooden-plate.jpeg?auto=compress&cs=tinysrgb&w=600',
    emoji: '🥟',
    status: 'ready_now',
    prepTimeMin: 5,
  },
  {
    id: 'haleem',
    name: 'Haleem',
    price: 180,
    category: 'meals',
    image:
      'https://images.pexels.com/photos/40135526/pexels-photo-40135526/free-photo-of-delicious-red-lentil-soup-with-croutons-and-lemon.jpeg?auto=compress&cs=tinysrgb&w=600',
    emoji: '🍲',
    status: 'out_of_stock',
    prepTimeMin: 18,
  },
  {
    id: 'shawarma',
    name: 'Shawarma',
    price: 180,
    category: 'fast_food',
    image:
      'https://images.pexels.com/photos/29306505/pexels-photo-29306505/free-photo-of-close-up-of-delicious-chicken-shawarma-wrap.jpeg?auto=compress&cs=tinysrgb&w=600',
    emoji: '🌯',
    status: 'made_to_order',
    prepTimeMin: 12,
  },
  {
    id: 'fries',
    name: 'Fries',
    price: 100,
    category: 'snacks',
    image:
      'https://images.pexels.com/photos/5779487/pexels-photo-5779487.jpeg?auto=compress&cs=tinysrgb&w=600',
    emoji: '🍟',
    status: 'ready_now',
    prepTimeMin: 8,
  },
];
