# seed (Retaj)
# the starter restaurants, dishes, options and promo codes
# db calls seed_database the first time the server starts

import sqlite3


# put the starter data in the database
def seed_database(conn):
    cursor = conn.cursor()

    restaurants = [
        ("r1", "The Reef Shack", "Burgers · Seaside grill",
         "Stacked burgers, golden fries and thick shakes."),

        ("r2", "Pasta Bella", "Italian · Pasta",
         "Comforting pasta, baked classics and Italian desserts."),

        ("r3", "Sushi House", "Japanese · Sushi",
         "Fresh sushi rolls, rice bowls and Japanese favorites."),

        ("r4", "Green Bowl", "Healthy · Salads",
         "Colorful bowls, fresh salads and feel-good drinks."),

        ("r5", "McDonald's", "Burgers · Fast food",
         "Classic burgers, crispy fries and familiar favorites."),

        ("r6", "KFC", "Fried chicken · Comfort food",
         "Crunchy chicken, tenders, wraps and shareable sides."),

        ("r7", "Domino's Pizza", "Pizza · Italian-American",
         "Cheesy pizzas, oven-baked sides and sweet bites."),

        ("r8", "Starbucks", "Coffee · Bakery",
         "Coffeehouse drinks, iced refreshers and bakery treats."),

        ("r9", "Pizza Hut", "Pizza · Family favorites",
         "Pan pizzas, pasta, wings and sides for sharing."),

        ("r10", "Burger King", "Flame-grilled burgers",
         "Flame-grilled classics, onion rings and cool drinks."),

        ("r11", "Subway", "Sandwiches · Fresh",
         "Build-your-own subs, salads and freshly baked cookies."),

        ("r12", "Dunkin'", "Coffee · Donuts",
         "Iced coffee, espresso drinks, donuts and breakfast bites.")
    ]

    cursor.executemany("""
        INSERT OR IGNORE INTO restaurants
        (id, name, cuisine, description)
        VALUES (?, ?, ?, ?)
    """, restaurants)

    print("Restaurants added:", len(restaurants))
    
    
    
    dishes = [
        ("d1", "r1", "The Reef Stack", "Main Dishes", 12.5, "Our signature: two grilled patties, melted cheddar, crisp lettuce, pickles and tangy reef sauce.", 1),
        ("d2", "r1", "Smoky Business", "Main Dishes", 14.5, "Flame-grilled beef, smoked cheddar, crispy onions and smoky BBQ sauce.", 1),
        ("d3", "r1", "The Crispy Chick", "Main Dishes", 13, "Crispy chicken, tangy slaw, dill pickles and spicy honey mayo.", 1),
        ("d4", "r1", "Tide Pool Fries", "Appetizers", 4.5, "Golden skin-on fries with reef sauce for dipping.", 1),
        ("d5", "r1", "Coral Strawberry Shake", "Drinks", 6.5, "Strawberry, vanilla ice cream and fresh milk.", 1),
        ("d6", "r1", "The Sweet Finish", "Desserts", 7, "Warm chocolate brownie with vanilla ice cream.", 1),
        ("d7", "r2", "Truffle Alfredo", "Main Dishes", 15, "Creamy parmesan sauce, mushrooms and a hint of truffle.", 1),
        ("d8", "r2", "Classic Margherita", "Main Dishes", 11, "Tomato, mozzarella, basil and olive oil.", 1),
        ("d9", "r2", "Tiramisu Cup", "Desserts", 6, "Coffee-soaked layers with mascarpone cream.", 1),
        ("d10", "r3", "Salmon Roll", "Main Dishes", 13, "Salmon, avocado and cucumber with sesame.", 1),
        ("d11", "r3", "Crispy Shrimp Roll", "Main Dishes", 14, "Crunchy shrimp roll with creamy house sauce.", 1),
        ("d12", "r3", "Edamame", "Appetizers", 5, "Steamed edamame with sea salt.", 1),
        ("d13", "r4", "Avocado Power Bowl", "Main Dishes", 12, "Avocado, quinoa, greens and roasted vegetables.", 1),
        ("d14", "r4", "Berry Yogurt Cup", "Desserts", 6, "Greek yogurt, berries, granola and honey.", 1),
        ("d15", "r4", "Fresh Citrus Juice", "Drinks", 4.5, "Fresh orange and citrus juice.", 1),

        ("extra1", "r5", "Big Mac Style Burger", "Main Dishes", 11.5, "Two beef patties, cheese, lettuce, pickles and tangy sauce.", 1),
        ("extra2", "r5", "Chicken Burger", "Main Dishes", 9.5, "Crispy chicken fillet with lettuce and creamy sauce.", 1),
        ("extra3", "r5", "Chicken Nuggets", "Appetizers", 6, "Golden bite-size chicken pieces with dipping sauce.", 1),
        ("extra4", "r5", "Apple Pie", "Desserts", 3.5, "Warm apple filling wrapped in crisp pastry.", 1),
        ("extra5", "r5", "Vanilla Milkshake", "Drinks", 5, "Chilled vanilla shake topped with a creamy finish.", 1),
        ("extra6", "r6", "Original Chicken Bucket", "Main Dishes", 18, "A shareable mix of crispy chicken pieces.", 1),
        ("extra7", "r6", "Hot Wings", "Appetizers", 8, "Crispy wings tossed in a gently spicy glaze.", 1),
        ("extra8", "r6", "Popcorn Chicken", "Appetizers", 7, "Bite-size crispy chicken with a peppery crunch.", 1),
        ("extra9", "r6", "Coleslaw", "Appetizers", 3, "Creamy cabbage slaw with a fresh crunch.", 1),
        ("extra10", "r6", "Chocolate Sundae", "Desserts", 4, "Soft-serve dessert with chocolate sauce.", 1),
        ("extra11", "r6", "Iced Lemon Drink", "Drinks", 3, "Cold citrus drink served over ice.", 1),
        ("extra12", "r7", "Pepperoni Pizza", "Main Dishes", 14, "Mozzarella, tomato sauce and pepperoni.", 1),
        ("extra13", "r7", "Four Cheese Pizza", "Main Dishes", 15, "A rich blend of four cheeses on a crisp base.", 1),
        ("extra14", "r7", "Garlic Bread", "Appetizers", 5, "Toasted bread with garlic butter and herbs.", 1),
        ("extra15", "r7", "Chicken Wings", "Appetizers", 8, "Oven-baked wings with a smoky glaze.", 1),
        ("extra16", "r7", "Choco Lava Cake", "Desserts", 5, "Warm chocolate cake with a soft center.", 1),
        ("extra17", "r7", "Pepsi", "Drinks", 2.5, "Chilled cola served cold.", 1),
        ("extra18", "r8", "Iced Caramel Latte", "Drinks", 6.5, "Espresso, milk and caramel over ice.", 1),
        ("extra19", "r8", "Iced Matcha Latte", "Drinks", 7, "Smooth matcha with milk and ice.", 1),
        ("extra20", "r8", "Cappuccino", "Drinks", 5.5, "Espresso topped with steamed milk foam.", 1),
        ("extra21", "r8", "Blueberry Muffin", "Desserts", 4, "Soft muffin filled with blueberries.", 1),
        ("extra22", "r8", "Chocolate Cookie", "Desserts", 3, "Freshly baked cookie with chocolate chunks.", 1),
        ("extra23", "r9", "Classic Pan Pizza", "Main Dishes", 15, "Thick golden crust with tomato and mozzarella.", 1),
        ("extra24", "r9", "BBQ Chicken Pizza", "Main Dishes", 16, "Chicken, barbecue sauce, onion and cheese.", 1),
        ("extra25", "r9", "Cheesy Bites", "Appetizers", 6, "Warm dough bites with melted cheese.", 1),
        ("extra26", "r9", "Cinnamon Sticks", "Desserts", 5, "Baked dough sticks dusted with cinnamon sugar.", 1),
        ("extra27", "r9", "Iced Tea", "Drinks", 3, "Refreshing chilled tea with lemon.", 1),
        ("extra28", "r10", "Whopper Style Burger", "Main Dishes", 12, "Flame-grilled beef, tomato, lettuce and onion.", 1),
        ("extra29", "r10", "Crispy Chicken Sandwich", "Main Dishes", 10, "Crispy chicken with lettuce and mayo.", 1),
        ("extra30", "r10", "Onion Rings", "Appetizers", 4, "Golden battered onion rings.", 1),
        ("extra31", "r10", "Loaded Fries", "Appetizers", 6, "Fries topped with cheese sauce and herbs.", 1),
        ("extra32", "r10", "Chocolate Shake", "Drinks", 5.5, "Chocolate milkshake with a creamy texture.", 1),
        ("extra33", "r11", "Italian B.M.T. Style Sub", "Main Dishes", 10, "Layered deli-style sandwich with fresh vegetables.", 1),
        ("extra34", "r11", "Chicken Teriyaki Sub", "Main Dishes", 11, "Chicken with sweet teriyaki-style sauce and greens.", 1),
        ("extra35", "r11", "Veggie Delite", "Main Dishes", 8, "Crunchy vegetables and your choice of dressing.", 1),
        ("extra36", "r11", "Chocolate Chip Cookie", "Desserts", 2.5, "Soft cookie with chocolate chips.", 1),
        ("extra37", "r11", "Lemonade", "Drinks", 3, "Fresh-tasting lemon drink served chilled.", 1),
        ("extra38", "r12", "Iced Original Coffee", "Drinks", 5, "Chilled coffee served over ice.", 1),
        ("extra39", "r12", "Caramel Latte", "Drinks", 6, "Espresso and steamed milk with caramel.", 1),
        ("extra40", "r12", "Glazed Donut", "Desserts", 2.5, "Classic soft donut with a sweet glaze.", 1),
        ("extra41", "r12", "Chocolate Donut", "Desserts", 3, "Chocolate-coated donut with a soft center.", 1),
        ("extra42", "r12", "Hash Browns", "Appetizers", 3, "Crispy golden potato bites.", 1),
        
        ("build", "r1", "Build your own Reef Stack", "Main Dishes", 7.5, "Choose your bun, patty, cheese, toppings and sauce. Stacked to order.", 1),

        ("deal1", "r1", "Reef Stack combo for two", "Deals", 29.9, "2 Reef Stacks, 2 Tide Pool Fries and 2 drinks.", 1),
        ("deal2", "r5", "Family burger box", "Deals", 34, "4 burgers, 2 large fries, 10 nuggets and 4 drinks.", 1),
        ("deal3", "r6", "Bucket night", "Deals", 22, "Original bucket, 2 sides and a 1.5L drink.", 1),
        ("deal4", "r7", "Two medium pizzas", "Deals", 21, "Any two medium pizzas with garlic bread.", 1),
        ("deal5", "r9", "Pan pizza feast", "Deals", 26, "Large pan pizza, cheesy bites and 2 drinks.", 1),
        ("deal6", "r8", "Coffee & muffin", "Deals", 8, "Any regular latte with a blueberry muffin.", 1),
        ("deal7", "r12", "Half dozen donuts", "Deals", 11, "6 glazed and chocolate donuts.", 1),
        ("deal8", "r10", "Flame-grilled duo", "Deals", 19.5, "2 flame-grilled burgers, onion rings and 2 shakes.", 1)

    ]

    cursor.executemany("""
        INSERT OR IGNORE INTO dishes
        (id, restaurant_id, name, category, price, description, available)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, dishes)

    print("Dishes added:", len(dishes))
    
    # option groups, the ids are unique even when the code is the same
    option_groups = [
        ("bun", "bun", "Bun", "one", None),
        ("patty", "patty", "Patty", "one", None),
        ("patties", "patties", "How many", "one", None),
        ("cheese", "cheese", "Cheese", "one", None),
        ("toppings", "toppings", "Toppings", "many", 4),
        ("sauce", "sauce", "Sauce", "one", None),
        ("meal", "meal", "Make it a meal", "one", None),
        ("meal_drink", "drink", "Meal drink", "one", None),
        ("burger_extras", "extras", "Extras", "many", 4),
        ("remove", "remove", "Remove", "many", None),
        ("sub_extras", "extras", "Extras", "many", None),
        ("dips", "dips", "Dipping sauces", "many", 2),
        ("side_size", "size", "Size", "one", None),
        ("pizza_size", "size", "Size", "one", None),
        ("crust", "crust", "Crust", "one", None),
        ("drink_size", "size", "Size", "one", None),
        ("ice", "ice", "Ice", "one", None),
        ("milk", "milk", "Milk", "one", None),
        ("coffee_add", "add", "Add-ons", "many", None),
        ("dessert_add", "add", "Extras", "many", None),
        ("sushi_pieces", "pieces", "Pieces", "one", None),
        ("sushi_add", "add", "On the side", "many", None),
        ("protein", "protein", "Add protein", "one", None),
        ("combo_drinks", "drinks", "Drinks", "one", None),
    ]

    options = [
        # Builder groups
        ("bun", "brioche", "Brioche", 0, 0, 1),
        ("bun", "sesame", "Sesame", 0, 0, 2),
        ("bun", "potato", "Potato", 0, 0, 3),
        ("patty", "beef", "Beef", 0, 0, 1),
        ("patty", "chicken", "Chicken", 0, 0, 2),
        ("patties", "1", "1", 0, 0, 1),
        ("patties", "2", "2", 3, 0, 2),
        ("patties", "3", "3", 5.5, 0, 3),
        ("cheese", "1", "1 Cheddar", 0, 1, 1),
        ("cheese", "0", "No cheese", 0, 0, 2),
        ("cheese", "2", "Double cheddar", 0.8, 0, 3),
        ("toppings", "lettuce", "Lettuce", 0, 1, 1),
        ("toppings", "tomato", "Tomato", 0, 1, 2),
        ("toppings", "onion", "Onion", 0, 0, 3),
        ("toppings", "pickles", "Pickles", 0, 1, 4),
        ("toppings", "jalapeno", "Jalapeno", 0.5, 0, 5),
        ("toppings", "bacon", "Bacon", 1.5, 0, 6),
        ("sauce", "house", "House", 0, 0, 1),
        ("sauce", "bbq", "BBQ", 0, 0, 2),
        ("sauce", "garlic", "Garlic", 0, 0, 3),
        ("sauce", "spicy", "Spicy", 0, 0, 4),
        ("sauce", "none", "None", 0, 0, 5),

        # Meal options
        ("meal", "none", "No meal", 0, 0, 1),
        ("meal", "meal", "Meal", 3.5, 0, 2),
        ("meal", "large", "Large meal", 4.75, 0, 3),
        ("meal_drink", "cola", "Cola", 0, 0, 1),
        ("meal_drink", "orange", "Orange", 0, 0, 2),
        ("meal_drink", "lemonade", "Lemonade", 0, 0, 3),
        ("meal_drink", "water", "Water", 0, 0, 4),

        # Burger extras
        ("burger_extras", "cheese", "Extra cheese", 1, 0, 1),
        ("burger_extras", "patty", "Extra patty", 3, 0, 2),
        ("burger_extras", "jalapeno", "Jalapeños", 0.5, 0, 3),
        ("burger_extras", "bacon", "Beef bacon", 1.5, 0, 4),
        ("burger_extras", "egg", "Fried egg", 1, 0, 5),

        # Remove ingredients
        ("remove", "onion", "Onion", 0, 0, 1),
        ("remove", "pickles", "Pickles", 0, 0, 2),
        ("remove", "tomato", "Tomato", 0, 0, 3),
        ("remove", "sauce", "Sauce", 0, 0, 4),

        # Sub extras
        ("sub_extras", "cheese", "Extra cheese", 1, 0, 1),
        ("sub_extras", "meat", "Extra meat", 3, 0, 2),
        ("sub_extras", "avocado", "Avocado", 1.5, 0, 3),

        # Dipping sauces
        ("dips", "ketchup", "Ketchup", 0, 0, 1),
        ("dips", "garlic", "Garlic", 0, 0, 2),
        ("dips", "bbq", "BBQ", 0, 0, 3),
        ("dips", "chili", "Chili", 0, 0, 4),
        ("dips", "ranch", "Ranch", 0, 0, 5),

        # Side size
        ("side_size", "regular", "Regular", 0, 0, 1),
        ("side_size", "large", "Large", 1.5, 0, 2),

        # Pizza size and crust
        ("pizza_size", "medium", "Medium", 0, 0, 1),
        ("pizza_size", "large", "Large", 4, 0, 2),
        ("pizza_size", "family", "Family", 7, 0, 3),
        ("crust", "classic", "Classic", 0, 0, 1),
        ("crust", "thin", "Thin", 0, 0, 2),
        ("crust", "stuffed", "Stuffed", 2, 0, 3),

        # Drink size, ice and milk
        ("drink_size", "regular", "Regular", 0, 0, 1),
        ("drink_size", "large", "Large", 1, 0, 2),
        ("ice", "regular", "Regular ice", 0, 0, 1),
        ("ice", "light", "Light ice", 0, 0, 2),
        ("ice", "none", "No ice", 0, 0, 3),
        ("milk", "whole", "Whole milk", 0, 0, 1),
        ("milk", "skimmed", "Skimmed milk", 0, 0, 2),
        ("milk", "oat", "Oat milk", 0.6, 0, 3),
        ("milk", "almond", "Almond milk", 0.6, 0, 4),

        # Coffee add-ons
        ("coffee_add", "shot", "Extra shot", 0.8, 0, 1),
        ("coffee_add", "vanilla", "Vanilla", 0.5, 0, 2),
        ("coffee_add", "caramel", "Caramel", 0.5, 0, 3),

        # Dessert extras
        ("dessert_add", "scoop", "Ice cream scoop", 1.5, 0, 1),
        ("dessert_add", "choc", "Chocolate", 0.5, 0, 2),
        ("dessert_add", "nuts", "Nuts", 0.75, 0, 3),

        # Sushi
        ("sushi_pieces", "6", "6 pieces", 0, 0, 1),
        ("sushi_pieces", "12", "12 pieces", 6, 0, 2),
        ("sushi_add", "wasabi", "Wasabi", 0, 0, 1),
        ("sushi_add", "ginger", "Ginger", 0, 0, 2),
        ("sushi_add", "soy", "Soy sauce", 0, 0, 3),

        # Protein
        ("protein", "none", "No extra protein", 0, 0, 1),
        ("protein", "chicken", "Chicken", 3, 0, 2),
        ("protein", "salmon", "Salmon", 4, 0, 3),
        ("protein", "tofu", "Tofu", 2, 0, 4),

        # Combo drinks
        ("combo_drinks", "cola", "Cola", 0, 0, 1),
        ("combo_drinks", "lemonade", "Lemonade", 0, 0, 2),
        ("combo_drinks", "tea", "Tea", 0, 0, 3),
    ]

    cursor.executemany("""
        INSERT OR IGNORE INTO option_groups
        (id, code, title, type, max_choices)
        VALUES (?, ?, ?, ?, ?)
    """, option_groups)

    cursor.executemany("""
        INSERT OR IGNORE INTO options
        (group_id, option_id, label, price, is_default, sort)
        VALUES (?, ?, ?, ?, ?, ?)
    """, options)

    print("Option groups added:", len(option_groups))
    print("Options added:", len(options))

    # connect option groups to the dishes that use them
    dish_option_groups = [
        # Build-your-own burger
        ("build", "bun", 1),
        ("build", "patty", 2),
        ("build", "patties", 3),
        ("build", "cheese", 4),
        ("build", "toppings", 5),
        ("build", "sauce", 6),

        # Reef Shack burgers
        ("d1", "meal", 1), ("d1", "meal_drink", 2),
        ("d1", "burger_extras", 3), ("d1", "remove", 4),
        ("d2", "meal", 1), ("d2", "meal_drink", 2),
        ("d2", "burger_extras", 3), ("d2", "remove", 4),
        ("d3", "meal", 1), ("d3", "meal_drink", 2),
        ("d3", "burger_extras", 3), ("d3", "remove", 4),

        # McDonald's-style burgers and Burger King-style sandwiches
        ("extra1", "meal", 1), ("extra1", "meal_drink", 2),
        ("extra1", "burger_extras", 3), ("extra1", "remove", 4),
        ("extra2", "meal", 1), ("extra2", "meal_drink", 2),
        ("extra2", "burger_extras", 3), ("extra2", "remove", 4),
        ("extra28", "meal", 1), ("extra28", "meal_drink", 2),
        ("extra28", "burger_extras", 3), ("extra28", "remove", 4),
        ("extra29", "meal", 1), ("extra29", "meal_drink", 2),
        ("extra29", "burger_extras", 3), ("extra29", "remove", 4),

        # Subway-style subs
        ("extra33", "meal", 1), ("extra33", "meal_drink", 2),
        ("extra33", "sub_extras", 3), ("extra33", "remove", 4),
        ("extra34", "meal", 1), ("extra34", "meal_drink", 2),
        ("extra34", "sub_extras", 3), ("extra34", "remove", 4),
        ("extra35", "meal", 1), ("extra35", "meal_drink", 2),
        ("extra35", "sub_extras", 3), ("extra35", "remove", 4),

        # Dips: nuggets, wings, chicken pieces and similar
        ("extra3", "dips", 1),
        ("extra6", "dips", 1),
        ("extra7", "dips", 1),
        ("extra8", "dips", 1),
        ("extra15", "dips", 1),

        # Fries and onion rings
        ("d4", "side_size", 1), ("d4", "dips", 2),
        ("extra30", "side_size", 1), ("extra30", "dips", 2),

        # Pizza choices
        ("d8", "pizza_size", 1), ("d8", "crust", 2),
        ("extra12", "pizza_size", 1), ("extra12", "crust", 2),
        ("extra13", "pizza_size", 1), ("extra13", "crust", 2),
        ("extra23", "pizza_size", 1), ("extra23", "crust", 2),
        ("extra24", "pizza_size", 1), ("extra24", "crust", 2),

        # Drinks
        ("d15", "drink_size", 1),
        ("extra17", "drink_size", 1), ("extra17", "ice", 2),
        ("extra18", "drink_size", 1), ("extra18", "milk", 2),
        ("extra18", "ice", 3), ("extra18", "coffee_add", 4),
        ("extra19", "drink_size", 1), ("extra19", "milk", 2),
        ("extra19", "ice", 3), ("extra19", "coffee_add", 4),
        ("extra20", "drink_size", 1), ("extra20", "milk", 2),
        ("extra20", "coffee_add", 3),
        ("extra38", "drink_size", 1), ("extra38", "ice", 2),
        ("extra39", "drink_size", 1), ("extra39", "milk", 2),
        ("extra39", "coffee_add", 3),

        # Shakes
        ("d5", "drink_size", 1),
        ("extra5", "drink_size", 1),
        ("extra32", "drink_size", 1),

        # Desserts
        ("d6", "dessert_add", 1),
        ("d9", "dessert_add", 1),
        ("extra10", "dessert_add", 1),
        ("extra16", "dessert_add", 1),

        # Sushi
        ("d10", "sushi_pieces", 1), ("d10", "sushi_add", 2),
        ("d11", "sushi_pieces", 1), ("d11", "sushi_add", 2),

        # Deals
        ("deal1", "combo_drinks", 1),
        ("deal2", "combo_drinks", 1),
        ("deal3", "combo_drinks", 1),
        ("deal4", "combo_drinks", 1),
        ("deal5", "combo_drinks", 1),
        ("deal6", "combo_drinks", 1),
        ("deal7", "combo_drinks", 1),
        ("deal8", "combo_drinks", 1),

        # Bowls and pasta
        ("d7", "protein", 1),
        ("d13", "protein", 1),
    ]

    cursor.executemany("""
        INSERT OR IGNORE INTO dish_option_groups
        (dish_id, group_id, sort)
        VALUES (?, ?, ?)
    """, dish_option_groups)

    print("Dish option groups added:", len(dish_option_groups))


    # delivery fee, minimum order, minutes and offer for each restaurant
    restaurant_details = [
        # id, delivery fee, minimum order, minutes, offer type, offer value, offer label
        ('r1', 1.99, 8, 35, None, 0, None),
        ('r2', 0, 12, 20, 'freedel', 0, 'Free delivery'),
        ('r3', 1.99, 10, 25, None, 0, None),
        ('r4', 0.99, 12, 20, 'freedel', 0, 'Free delivery'),
        ('r5', 2.49, 12, 25, None, 0, None),
        ('r6', 0.99, 5, 40, None, 0, None),
        ('r7', 1.99, 5, 15, 'pct', 20, '20% off'),
        ('r8', 2.49, 10, 20, 'freedel', 0, 'Free delivery'),
        ('r9', 1.49, 10, 25, None, 0, None),
        ('r10', 2.49, 5, 35, None, 0, None),
        ('r11', 0.99, 8, 30, 'pct', 10, '10% off'),
        ('r12', 2.49, 8, 25, None, 0, None),
    ]

    for r in restaurant_details:
        cursor.execute("""
            UPDATE restaurants
            SET delivery_fee = ?, min_order = ?, eta_minutes = ?,
                offer_type = ?, offer_value = ?, offer_label = ?
            WHERE id = ?
        """, (r[1], r[2], r[3], r[4], r[5], r[6], r[0]))

    # calories and vegetarian (1 = yes) for each dish
    dish_details = [
        # id, calories, vegetarian
        ('d1', 850, 0),
        ('d2', 700, 0),
        ('d3', 640, 0),
        ('d4', 430, 1),
        ('d5', 530, 1),
        ('d6', 520, 1),
        ('d7', 770, 1),
        ('d8', 1130, 1),
        ('d9', 330, 1),
        ('d10', 320, 0),
        ('d11', 380, 0),
        ('d12', 430, 1),
        ('d13', 490, 1),
        ('d14', 340, 1),
        ('d15', 100, 1),
        ('extra1', 900, 0),
        ('extra2', 610, 0),
        ('extra3', 450, 0),
        ('extra4', 440, 1),
        ('extra5', 570, 1),
        ('extra6', 1520, 0),
        ('extra7', 550, 0),
        ('extra8', 400, 0),
        ('extra9', 470, 1),
        ('extra10', 150, 1),
        ('extra11', 210, 1),
        ('extra12', 1070, 0),
        ('extra13', 1130, 1),
        ('extra14', 320, 1),
        ('extra15', 560, 0),
        ('extra16', 450, 1),
        ('extra17', 200, 1),
        ('extra18', 190, 1),
        ('extra19', 250, 1),
        ('extra20', 180, 1),
        ('extra21', 400, 1),
        ('extra22', 200, 1),
        ('extra23', 1060, 1),
        ('extra24', 1120, 0),
        ('extra25', 320, 1),
        ('extra26', 370, 1),
        ('extra27', 130, 1),
        ('extra28', 670, 0),
        ('extra29', 610, 0),
        ('extra30', 460, 1),
        ('extra31', 370, 1),
        ('extra32', 590, 1),
        ('extra33', 470, 0),
        ('extra34', 530, 0),
        ('extra35', 470, 1),
        ('extra36', 210, 1),
        ('extra37', 150, 1),
        ('extra38', 240, 1),
        ('extra39', 130, 1),
        ('extra40', 240, 1),
        ('extra41', 200, 1),
        ('extra42', 360, 1),
        ('build', 620, 0),
        ('deal1', 1350, 0),
        ('deal2', 1420, 0),
        ('deal3', 1360, 0),
        ('deal4', 1420, 0),
        ('deal5', 1360, 0),
        ('deal6', 1420, 0),
        ('deal7', 1360, 0),
        ('deal8', 1420, 0),
    ]

    for d in dish_details:
        cursor.execute("UPDATE dishes SET calories = ?, vegetarian = ? WHERE id = ?", (d[1], d[2], d[0]))

    promo_codes = [
        ("AKELNY20", "20% off, up to $8", 15, 20, 8, 0, 0),
        ("WELCOME5", "$5 off orders over $20", 20, 0, 0, 5, 0),
        ("FREEDEL", "Free delivery", 0, 0, 0, 0, 1),
    ]

    cursor.executemany("""
        INSERT OR IGNORE INTO promo_codes
        (code, label, min_order, percent_off, max_discount,
         amount_off, free_delivery)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, promo_codes)

    print("Promo codes added:", len(promo_codes))
