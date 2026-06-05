export const STORAGE_KEYS = {
  session: "ssb_active_session",
  users: "ssb_demo_users",
  admins: "ssb_demo_admins",
  orders: "ssb_orders",
};

export const demoUsers = [
  {
    name: "Demo Customer",
    email: "guest@smartbill.com",
    password: "guest123",
  },
];

export const demoAdmins = [
  {
    name: "Billing Counter",
    email: "billing@smartbill.com",
    password: "billing123",
    area: "Billing Counter",
  },
  {
    name: "Kitchen Counter",
    email: "kitchen@smartbill.com",
    password: "kitchen123",
    area: "Kitchen Counter",
  },
];

const tableZones = ["A", "B", "C", "D", "E"];
const serialSeeds = [
  "7421",
  "9184",
  "3057",
  "6642",
  "1298",
  "5730",
  "4816",
  "8205",
  "2379",
  "6951",
];

export const tableSerials = Array.from({ length: 50 }, (_, index) => {
  const tableNumber = index + 1;
  const zone = tableZones[Math.floor(index / 10)];
  const seat = `${zone}${String((index % 10) + 1).padStart(2, "0")}`;
  const seed = serialSeeds[index % serialSeeds.length];

  return {
    id: tableNumber,
    zone,
    seat,
    serial: `SSB-${seat}-${seed}`,
    capacity: index % 5 === 0 ? 6 : index % 3 === 0 ? 4 : 2,
  };
});

const menuCatalog = [
  {
    category: "Breakfast",
    items: [
      ["Idli", 45],
      ["Mini Idli", 55],
      ["Vada", 40],
      ["Medu Vada", 45],
      ["Dosa", 75],
      ["Plain Dosa", 65],
      ["Masala Dosa", 95],
      ["Onion Dosa", 105],
      ["Rava Dosa", 120],
      ["Mysore Dosa", 125],
      ["Pesarattu", 110],
      ["Upma", 65],
      ["Pongal", 80],
      ["Poori", 75],
      ["Chapati", 60],
      ["Paratha", 80],
      ["Aloo Paratha", 110],
      ["Bread Omelette", 90],
      ["Sandwich", 95],
      ["Uttapam", 100],
    ],
  },
  {
    category: "Starters",
    items: [
      ["Veg Manchurian", 170],
      ["Gobi Manchurian", 160],
      ["Paneer 65", 210],
      ["Paneer Tikka", 240],
      ["Mushroom 65", 190],
      ["Crispy Corn", 170],
      ["Spring Roll", 150],
      ["Chicken 65", 230],
      ["Chicken Lollipop", 260],
      ["Chicken Tikka", 280],
      ["Dragon Chicken", 290],
      ["Chilli Chicken", 260],
      ["Apollo Fish", 320],
      ["Fish Fry", 300],
      ["Prawn Fry", 340],
    ],
  },
  {
    category: "Soups",
    items: [
      ["Tomato Soup", 90],
      ["Sweet Corn Soup", 100],
      ["Manchow Soup", 120],
      ["Hot & Sour Soup", 120],
      ["Mushroom Soup", 130],
      ["Chicken Soup", 140],
      ["Chicken Corn Soup", 150],
      ["Mutton Soup", 180],
      ["Seafood Soup", 210],
    ],
  },
  {
    category: "Salads",
    items: [
      ["Green Salad", 90],
      ["Caesar Salad", 180],
      ["Greek Salad", 190],
      ["Fruit Salad", 150],
      ["Chicken Salad", 220],
      ["Russian Salad", 170],
    ],
  },
  {
    category: "Burgers & Sandwiches",
    items: [
      ["Veg Burger", 130],
      ["Cheese Burger", 160],
      ["Chicken Burger", 190],
      ["Double Chicken Burger", 250],
      ["Veg Sandwich", 110],
      ["Grilled Sandwich", 140],
      ["Club Sandwich", 180],
      ["Chicken Sandwich", 190],
    ],
  },
  {
    category: "Snacks",
    items: [
      ["French Fries", 110],
      ["Peri Peri Fries", 130],
      ["Loaded Fries", 180],
      ["Nuggets", 160],
      ["Popcorn Chicken", 190],
      ["Cheese Balls", 160],
      ["Samosa", 35],
      ["Cutlet", 60],
      ["Pakora", 80],
      ["Bajji", 70],
    ],
  },
  {
    category: "Street Food",
    items: [
      ["Pani Puri", 60],
      ["Bhel Puri", 70],
      ["Sev Puri", 80],
      ["Dahi Puri", 90],
      ["Pav Bhaji", 130],
      ["Vada Pav", 60],
      ["Dabeli", 70],
      ["Ragda Patties", 110],
      ["Chole Bhature", 150],
    ],
  },
  {
    category: "Pizza",
    items: [
      ["Margherita", 220],
      ["Farmhouse", 300],
      ["Veg Supreme", 330],
      ["Paneer Pizza", 320],
      ["Corn Pizza", 260],
      ["Chicken Pizza", 360],
      ["BBQ Chicken Pizza", 390],
      ["Pepperoni Pizza", 420],
      ["Meat Lovers Pizza", 460],
    ],
  },
  {
    category: "Pasta",
    items: [
      ["White Sauce Pasta", 240],
      ["Red Sauce Pasta", 220],
      ["Alfredo Pasta", 260],
      ["Arrabbiata Pasta", 240],
      ["Pink Sauce Pasta", 250],
      ["Chicken Pasta", 300],
    ],
  },
  {
    category: "Noodles",
    items: [
      ["Veg Noodles", 160],
      ["Hakka Noodles", 180],
      ["Schezwan Noodles", 190],
      ["Singapore Noodles", 210],
      ["Chicken Noodles", 230],
      ["Egg Noodles", 190],
      ["Mixed Noodles", 260],
    ],
  },
  {
    category: "Rice",
    items: [
      ["Plain Rice", 80],
      ["Jeera Rice", 120],
      ["Lemon Rice", 110],
      ["Tomato Rice", 120],
      ["Coconut Rice", 130],
      ["Pulihora", 110],
      ["Curd Rice", 100],
      ["Veg Fried Rice", 170],
      ["Egg Fried Rice", 190],
      ["Chicken Fried Rice", 230],
      ["Mixed Fried Rice", 260],
    ],
  },
  {
    category: "Biryani",
    items: [
      ["Veg Biryani", 220],
      ["Paneer Biryani", 260],
      ["Mushroom Biryani", 250],
      ["Egg Biryani", 240],
      ["Chicken Dum Biryani", 320],
      ["Chicken Fry Piece Biryani", 350],
      ["Boneless Chicken Biryani", 370],
      ["Mutton Biryani", 430],
      ["Fish Biryani", 380],
      ["Prawn Biryani", 420],
      ["Mixed Meat Biryani", 480],
      ["Family Pack Biryani", 850],
    ],
  },
  {
    category: "Veg Curries",
    items: [
      ["Paneer Butter Masala", 260],
      ["Kadai Paneer", 250],
      ["Palak Paneer", 240],
      ["Shahi Paneer", 280],
      ["Mixed Veg Curry", 200],
      ["Veg Kolhapuri", 220],
      ["Malai Kofta", 260],
      ["Dal Tadka", 160],
      ["Dal Fry", 150],
      ["Chana Masala", 180],
      ["Rajma Masala", 190],
    ],
  },
  {
    category: "Non-Veg Curries",
    items: [
      ["Butter Chicken", 320],
      ["Kadai Chicken", 310],
      ["Chicken Curry", 280],
      ["Chicken Masala", 300],
      ["Mutton Curry", 390],
      ["Mutton Rogan Josh", 430],
      ["Fish Curry", 330],
      ["Prawn Curry", 390],
      ["Chicken Tikka Masala", 340],
    ],
  },
  {
    category: "Breads",
    items: [
      ["Plain Naan", 45],
      ["Butter Naan", 55],
      ["Garlic Naan", 70],
      ["Cheese Naan", 110],
      ["Tandoori Roti", 35],
      ["Butter Roti", 45],
      ["Kulcha", 60],
      ["Laccha Paratha", 75],
      ["Rumali Roti", 50],
    ],
  },
  {
    category: "Egg Specials",
    items: [
      ["Omelette", 70],
      ["Double Omelette", 100],
      ["Egg Bhurji", 120],
      ["Egg Curry", 170],
      ["Egg Masala", 180],
      ["Egg Fried Rice", 190],
      ["Egg Noodles", 190],
    ],
  },
  {
    category: "Wraps & Rolls",
    items: [
      ["Veg Roll", 120],
      ["Paneer Roll", 160],
      ["Egg Roll", 140],
      ["Chicken Roll", 190],
      ["Shawarma", 170],
      ["Chicken Shawarma", 190],
      ["Mexican Wrap", 220],
    ],
  },
  {
    category: "South Indian Meals",
    items: [
      ["Mini Meals", 150],
      ["Veg Meals", 190],
      ["Andhra Meals", 220],
      ["South Indian Thali", 240],
      ["Full Meals", 260],
      ["Special Meals", 320],
    ],
  },
  {
    category: "North Indian Meals",
    items: [
      ["Veg Thali", 230],
      ["Deluxe Thali", 300],
      ["Punjabi Thali", 320],
      ["Special Thali", 380],
    ],
  },
  {
    category: "Chinese",
    items: [
      ["Veg Manchurian", 170],
      ["Chilli Paneer", 230],
      ["Chilli Mushroom", 210],
      ["Chilli Chicken", 260],
      ["Dragon Chicken", 290],
      ["Fried Rice", 180],
      ["Noodles", 170],
      ["Schezwan Rice", 200],
    ],
  },
  {
    category: "Italian",
    items: [
      ["Pizza", 260],
      ["Pasta", 240],
      ["Lasagna", 340],
      ["Risotto", 330],
      ["Garlic Bread", 140],
    ],
  },
  {
    category: "Mexican",
    items: [
      ["Tacos", 220],
      ["Burritos", 260],
      ["Nachos", 210],
      ["Quesadilla", 250],
      ["Enchiladas", 290],
    ],
  },
  {
    category: "Thai",
    items: [
      ["Thai Green Curry", 340],
      ["Thai Red Curry", 340],
      ["Pad Thai", 310],
      ["Thai Fried Rice", 280],
    ],
  },
  {
    category: "Japanese",
    items: [
      ["Sushi", 420],
      ["Maki Rolls", 380],
      ["Ramen", 350],
      ["Tempura", 390],
      ["Udon", 330],
    ],
  },
  {
    category: "Bakery",
    items: [
      ["Puff", 45],
      ["Veg Puff", 50],
      ["Egg Puff", 65],
      ["Chicken Puff", 80],
      ["Donut", 90],
      ["Croissant", 120],
      ["Muffin", 110],
      ["Cookies", 80],
      ["Brownie", 130],
    ],
  },
  {
    category: "Desserts",
    items: [
      ["Gulab Jamun", 80],
      ["Rasgulla", 80],
      ["Rasmalai", 120],
      ["Jalebi", 90],
      ["Carrot Halwa", 130],
      ["Double Ka Meetha", 140],
      ["Kheer", 110],
      ["Payasam", 110],
      ["Brownie", 150],
      ["Cheesecake", 220],
      ["Chocolate Cake", 200],
      ["Tiramisu", 240],
    ],
  },
  {
    category: "Ice Cream",
    items: [
      ["Vanilla", 80],
      ["Chocolate", 90],
      ["Strawberry", 90],
      ["Butterscotch", 100],
      ["Black Current", 100],
      ["Mango", 100],
      ["Sundae", 160],
      ["Ice Cream Cake", 240],
    ],
  },
  {
    category: "Beverages",
    items: [
      ["Water", 25],
      ["Soda", 45],
      ["Coke", 60],
      ["Pepsi", 60],
      ["Sprite", 60],
      ["Fanta", 60],
      ["Tea", 30],
      ["Coffee", 50],
      ["Green Tea", 60],
      ["Cappuccino", 120],
      ["Latte", 130],
      ["Espresso", 100],
    ],
  },
  {
    category: "Juices",
    items: [
      ["Orange Juice", 120],
      ["Apple Juice", 130],
      ["Mango Juice", 130],
      ["Pineapple Juice", 120],
      ["Watermelon Juice", 110],
      ["Mixed Fruit Juice", 150],
    ],
  },
  {
    category: "Milkshakes",
    items: [
      ["Chocolate Shake", 160],
      ["Oreo Shake", 180],
      ["Vanilla Shake", 140],
      ["Strawberry Shake", 150],
      ["Mango Shake", 160],
      ["Banana Shake", 130],
    ],
  },
  {
    category: "Mocktails",
    items: [
      ["Virgin Mojito", 160],
      ["Blue Lagoon", 170],
      ["Fruit Punch", 180],
      ["Watermelon Cooler", 150],
      ["Lemon Mint Cooler", 140],
      ["Kiwi Mojito", 180],
    ],
  },
  {
    category: "Healthy Menu",
    items: [
      ["Oats Bowl", 140],
      ["Fruit Bowl", 160],
      ["Protein Salad", 240],
      ["Grilled Chicken", 320],
      ["Grilled Fish", 360],
      ["Sprouts Salad", 130],
      ["Smoothie Bowl", 220],
    ],
  },
  {
    category: "Kids Menu",
    items: [
      ["Mini Burger", 110],
      ["Mini Pizza", 150],
      ["French Fries", 90],
      ["Nuggets", 130],
      ["Pasta", 150],
      ["Ice Cream", 80],
    ],
  },
  {
    category: "Combo Meals",
    items: [
      ["Burger + Fries + Drink", 260],
      ["Pizza Combo", 380],
      ["Family Meal Combo", 950],
      ["Biryani Combo", 420],
      ["Shawarma Combo", 290],
      ["Thali Combo", 360],
    ],
  },
];

const categoryPrepTimes = {
  Breakfast: "8 min",
  Starters: "14 min",
  Soups: "9 min",
  Salads: "7 min",
  "Burgers & Sandwiches": "12 min",
  Snacks: "10 min",
  "Street Food": "9 min",
  Pizza: "18 min",
  Pasta: "16 min",
  Noodles: "14 min",
  Rice: "13 min",
  Biryani: "22 min",
  "Veg Curries": "18 min",
  "Non-Veg Curries": "21 min",
  Breads: "6 min",
  "Egg Specials": "12 min",
  "Wraps & Rolls": "12 min",
  "South Indian Meals": "16 min",
  "North Indian Meals": "18 min",
  Chinese: "15 min",
  Italian: "18 min",
  Mexican: "17 min",
  Thai: "19 min",
  Japanese: "20 min",
  Bakery: "8 min",
  Desserts: "7 min",
  "Ice Cream": "5 min",
  Beverages: "4 min",
  Juices: "6 min",
  Milkshakes: "7 min",
  Mocktails: "7 min",
  "Healthy Menu": "12 min",
  "Kids Menu": "10 min",
  "Combo Meals": "20 min",
};

const categoryBadges = {
  Breakfast: "Morning",
  Starters: "Starter",
  Soups: "Warm",
  Salads: "Fresh",
  "Burgers & Sandwiches": "Grab",
  Snacks: "Snack",
  "Street Food": "Street",
  Pizza: "Oven",
  Pasta: "Saucy",
  Noodles: "Wok",
  Rice: "Classic",
  Biryani: "Aroma",
  "Veg Curries": "Veg",
  "Non-Veg Curries": "Non-veg",
  Breads: "Tandoor",
  "Egg Specials": "Egg",
  "Wraps & Rolls": "Roll",
  "South Indian Meals": "Meal",
  "North Indian Meals": "Thali",
  Chinese: "Chinese",
  Italian: "Italian",
  Mexican: "Mexican",
  Thai: "Thai",
  Japanese: "Japanese",
  Bakery: "Baked",
  Desserts: "Sweet",
  "Ice Cream": "Chilled",
  Beverages: "Drink",
  Juices: "Juice",
  Milkshakes: "Shake",
  Mocktails: "Cooler",
  "Healthy Menu": "Healthy",
  "Kids Menu": "Kids",
  "Combo Meals": "Combo",
};

export const menuItems = menuCatalog.flatMap((section, sectionIndex) =>
  section.items.map(([name, price], itemIndex) => ({
    id: `m${String(sectionIndex + 1).padStart(2, "0")}${String(itemIndex + 1).padStart(3, "0")}`,
    name,
    category: section.category,
    price,
    prepTime: categoryPrepTimes[section.category] || "12 min",
    badge: categoryBadges[section.category] || "Fresh",
    description: `Freshly prepared ${name} from the ${section.category} menu.`,
  }))
);

export const orderStages = [
  "New order",
  "Billing review",
  "Kitchen accepted",
  "Preparing",
  "Ready",
  "Served",
  "Closed",
];

export const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export const nowTime = () =>
  new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "short",
  }).format(new Date());

export const calculateBill = (items) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const serviceCharge = Math.round(subtotal * 0.04);
  const gst = Math.round(subtotal * 0.05);

  return {
    subtotal,
    serviceCharge,
    gst,
    total: subtotal + serviceCharge + gst,
  };
};
