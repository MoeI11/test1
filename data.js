/* ==========================================================
 * js/data.js
 * Starter restaurants and dishes (the backend will replace this with GET /api/restaurants)
 * ========================================================== */

const starterRestaurants = [
  {id:"r1",name:"The Reef Shack",cuisine:"Burgers · Seaside grill",description:"Stacked burgers, golden fries and thick shakes.",image:"https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r2",name:"Pasta Bella",cuisine:"Italian · Pasta",description:"Comforting pasta, baked classics and Italian desserts.",image:"https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r3",name:"Sushi House",cuisine:"Japanese · Sushi",description:"Fresh sushi rolls, rice bowls and Japanese favorites.",image:"https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r4",name:"Green Bowl",cuisine:"Healthy · Salads",description:"Colorful bowls, fresh salads and feel-good drinks.",image:"https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1000&q=85",active:true}
];
const starterDishes = [
  ["r1","The Reef Stack","Main Dishes",12.5,"Our signature: two grilled patties, melted cheddar, crisp lettuce, pickles and tangy reef sauce.","https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85"],
  ["r1","Smoky Business","Main Dishes",14.5,"Flame-grilled beef, smoked cheddar, crispy onions and smoky BBQ sauce.","https://images.unsplash.com/photo-1553979459-d2229ba7433a?auto=format&fit=crop&w=900&q=85"],
  ["r1","The Crispy Chick","Main Dishes",13,"Crispy chicken, tangy slaw, dill pickles and spicy honey mayo.","https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=85"],
  ["r1","Tide Pool Fries","Appetizers",4.5,"Golden skin-on fries with reef sauce for dipping.","https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=85"],
  ["r1","Coral Strawberry Shake","Drinks",6.5,"Strawberry, vanilla ice cream and fresh milk.","https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&q=85"],
  ["r1","The Sweet Finish","Desserts",7,"Warm chocolate brownie with vanilla ice cream.","https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85"],
  ["r2","Truffle Alfredo","Main Dishes",15,"Creamy parmesan sauce, mushrooms and a hint of truffle.","https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=900&q=85"],
  ["r2","Classic Margherita","Main Dishes",11,"Tomato, mozzarella, basil and olive oil.","https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=85"],
  ["r2","Tiramisu Cup","Desserts",6,"Coffee-soaked layers with mascarpone cream.","https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=900&q=85"],
  ["r3","Salmon Roll","Main Dishes",13,"Salmon, avocado and cucumber with sesame.","https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=85"],
  ["r3","Crispy Shrimp Roll","Main Dishes",14,"Crunchy shrimp roll with creamy house sauce.","https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=900&q=85"],
  ["r3","Edamame","Appetizers",5,"Steamed edamame with sea salt.","https://images.unsplash.com/photo-1563897539633-7374c276c212?auto=format&fit=crop&w=900&q=85"],
  ["r4","Avocado Power Bowl","Main Dishes",12,"Avocado, quinoa, greens and roasted vegetables.","https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85"],
  ["r4","Berry Yogurt Cup","Desserts",6,"Greek yogurt, berries, granola and honey.","https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85"],
  ["r4","Fresh Citrus Juice","Drinks",4.5,"Fresh orange and citrus juice.","https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=900&q=85"]
].map((d,i)=>({id:"d"+(i+1),restaurantId:d[0],name:d[1],category:d[2],price:d[3],description:d[4],image:d[5],available:true}));

const extraRestaurants = [
  {id:"r5",name:"McDonald's",cuisine:"Burgers · Fast food",description:"Classic burgers, crispy fries and familiar favorites.",image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r6",name:"KFC",cuisine:"Fried chicken · Comfort food",description:"Crunchy chicken, tenders, wraps and shareable sides.",image:"https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r7",name:"Domino's Pizza",cuisine:"Pizza · Italian-American",description:"Cheesy pizzas, oven-baked sides and sweet bites.",image:"https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r8",name:"Starbucks",cuisine:"Coffee · Bakery",description:"Coffeehouse drinks, iced refreshers and bakery treats.",image:"https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r9",name:"Pizza Hut",cuisine:"Pizza · Family favorites",description:"Pan pizzas, pasta, wings and sides for sharing.",image:"https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r10",name:"Burger King",cuisine:"Flame-grilled burgers",description:"Flame-grilled classics, onion rings and cool drinks.",image:"https://images.unsplash.com/photo-1553979459-d2229ba7433a?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r11",name:"Subway",cuisine:"Sandwiches · Fresh",description:"Build-your-own subs, salads and freshly baked cookies.",image:"https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=1000&q=85",active:true},
  {id:"r12",name:"Dunkin'",cuisine:"Coffee · Donuts",description:"Iced coffee, espresso drinks, donuts and breakfast bites.",image:"https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=1000&q=85",active:true}
];
const extraDishRows = [
 ["r5","Big Mac Style Burger","Main Dishes",11.5,"Two beef patties, cheese, lettuce, pickles and tangy sauce.","https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85"],
 ["r5","Chicken Burger","Main Dishes",9.5,"Crispy chicken fillet with lettuce and creamy sauce.","https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=85"],
 ["r5","Chicken Nuggets","Appetizers",6,"Golden bite-size chicken pieces with dipping sauce.","https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=85"],
 ["r5","Apple Pie","Desserts",3.5,"Warm apple filling wrapped in crisp pastry.","https://images.unsplash.com/photo-1568571780765-9276ac8b75a3?auto=format&fit=crop&w=900&q=85"],
 ["r5","Vanilla Milkshake","Drinks",5,"Chilled vanilla shake topped with a creamy finish.","https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&q=85"],
 ["r6","Original Chicken Bucket","Main Dishes",18,"A shareable mix of crispy chicken pieces.","https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=900&q=85"],
 ["r6","Hot Wings","Appetizers",8,"Crispy wings tossed in a gently spicy glaze.","https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=900&q=85"],
 ["r6","Popcorn Chicken","Appetizers",7,"Bite-size crispy chicken with a peppery crunch.","https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=85"],
 ["r6","Coleslaw","Appetizers",3,"Creamy cabbage slaw with a fresh crunch.","https://images.unsplash.com/photo-1625938145744-e380515399bf?auto=format&fit=crop&w=900&q=85"],
 ["r6","Chocolate Sundae","Desserts",4,"Soft-serve dessert with chocolate sauce.","https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=85"],
 ["r6","Iced Lemon Drink","Drinks",3,"Cold citrus drink served over ice.","https://images.unsplash.com/photo-1513558161293-cg3f0f5b4f8b?auto=format&fit=crop&w=900&q=85"],
 ["r7","Pepperoni Pizza","Main Dishes",14,"Mozzarella, tomato sauce and pepperoni.","https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=85"],
 ["r7","Four Cheese Pizza","Main Dishes",15,"A rich blend of four cheeses on a crisp base.","https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=900&q=85"],
 ["r7","Garlic Bread","Appetizers",5,"Toasted bread with garlic butter and herbs.","https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=900&q=85"],
 ["r7","Chicken Wings","Appetizers",8,"Oven-baked wings with a smoky glaze.","https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=900&q=85"],
 ["r7","Choco Lava Cake","Desserts",5,"Warm chocolate cake with a soft center.","https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85"],
 ["r7","Pepsi","Drinks",2.5,"Chilled cola served cold.","https://images.unsplash.com/photo-1629203851122-3726ecdf080e?auto=format&fit=crop&w=900&q=85"],
 ["r8","Iced Caramel Latte","Drinks",6.5,"Espresso, milk and caramel over ice.","https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=85"],
 ["r8","Iced Matcha Latte","Drinks",7,"Smooth matcha with milk and ice.","https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=900&q=85"],
 ["r8","Cappuccino","Drinks",5.5,"Espresso topped with steamed milk foam.","https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=900&q=85"],
 ["r8","Blueberry Muffin","Desserts",4,"Soft muffin filled with blueberries.","https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=900&q=85"],
 ["r8","Chocolate Cookie","Desserts",3,"Freshly baked cookie with chocolate chunks.","https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=900&q=85"],
 ["r9","Classic Pan Pizza","Main Dishes",15,"Thick golden crust with tomato and mozzarella.","https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=900&q=85"],
 ["r9","BBQ Chicken Pizza","Main Dishes",16,"Chicken, barbecue sauce, onion and cheese.","https://images.unsplash.com/photo-1594007654729-407eedc4be65?auto=format&fit=crop&w=900&q=85"],
 ["r9","Cheesy Bites","Appetizers",6,"Warm dough bites with melted cheese.","https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=900&q=85"],
 ["r9","Cinnamon Sticks","Desserts",5,"Baked dough sticks dusted with cinnamon sugar.","https://images.unsplash.com/photo-1514516870926-206989a0b4e8?auto=format&fit=crop&w=900&q=85"],
 ["r9","Iced Tea","Drinks",3,"Refreshing chilled tea with lemon.","https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=85"],
 ["r10","Whopper Style Burger","Main Dishes",12,"Flame-grilled beef, tomato, lettuce and onion.","https://images.unsplash.com/photo-1553979459-d2229ba7433a?auto=format&fit=crop&w=900&q=85"],
 ["r10","Crispy Chicken Sandwich","Main Dishes",10,"Crispy chicken with lettuce and mayo.","https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=85"],
 ["r10","Onion Rings","Appetizers",4,"Golden battered onion rings.","https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=900&q=85"],
 ["r10","Loaded Fries","Appetizers",6,"Fries topped with cheese sauce and herbs.","https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=85"],
 ["r10","Chocolate Shake","Drinks",5.5,"Chocolate milkshake with a creamy texture.","https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&q=85"],
 ["r11","Italian B.M.T. Style Sub","Main Dishes",10,"Layered deli-style sandwich with fresh vegetables.","https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=900&q=85"],
 ["r11","Chicken Teriyaki Sub","Main Dishes",11,"Chicken with sweet teriyaki-style sauce and greens.","https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=900&q=85"],
 ["r11","Veggie Delite","Main Dishes",8,"Crunchy vegetables and your choice of dressing.","https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85"],
 ["r11","Chocolate Chip Cookie","Desserts",2.5,"Soft cookie with chocolate chips.","https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=900&q=85"],
 ["r11","Lemonade","Drinks",3,"Fresh-tasting lemon drink served chilled.","https://images.unsplash.com/photo-1513558161293-cg3f0f5b4f8b?auto=format&fit=crop&w=900&q=85"],
 ["r12","Iced Original Coffee","Drinks",5,"Chilled coffee served over ice.","https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=900&q=85"],
 ["r12","Caramel Latte","Drinks",6,"Espresso and steamed milk with caramel.","https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=85"],
 ["r12","Glazed Donut","Desserts",2.5,"Classic soft donut with a sweet glaze.","https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=85"],
 ["r12","Chocolate Donut","Desserts",3,"Chocolate-coated donut with a soft center.","https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=85"],
 ["r12","Hash Browns","Appetizers",3,"Crispy golden potato bites.","https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=900&q=85"]
].map((d,i)=>({id:"extra"+(i+1),restaurantId:d[0],name:d[1],category:d[2],price:d[3],description:d[4],image:d[5],available:true}));
