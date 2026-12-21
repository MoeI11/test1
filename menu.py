# menu (Mohamed)
# restaurants, menus and dishes
#   GET /api/restaurants
#   GET /api/restaurants/<id>/menu
#   GET /api/dishes/<id>

from flask import Blueprint, jsonify, request
from db import get_db, error

menu_bp = Blueprint("menu", __name__)

# the order of the sections in a menu
CATEGORY_ORDER = ["Deals", "Main Dishes", "Appetizers", "Desserts", "Drinks"]


# turn a restaurant row into a dict
def restaurant_to_dict(row):
    offer = None
    if row["offer_type"] is not None:
        offer = {"type": row["offer_type"], "value": row["offer_value"], "label": row["offer_label"]}
    return {
        "id": row["id"],
        "name": row["name"],
        "cuisine": row["cuisine"],
        "description": row["description"],
        "delivery_fee": row["delivery_fee"],
        "min_order": row["min_order"],
        "eta_minutes": row["eta_minutes"],
        "offer": offer,
    }


# all the option groups of one dish, with their choices
def get_option_groups(dish_id):
    db = get_db()
    group_rows = db.execute(
        "SELECT option_groups.* FROM option_groups "
        "JOIN dish_option_groups ON dish_option_groups.group_id = option_groups.id "
        "WHERE dish_option_groups.dish_id = ? "
        "ORDER BY dish_option_groups.sort",
        (dish_id,)).fetchall()

    groups = []
    for group in group_rows:
        option_rows = db.execute(
            "SELECT * FROM options WHERE group_id = ? ORDER BY sort", (group["id"],)).fetchall()
        choices = []
        for option in option_rows:
            choices.append({
                "id": option["option_id"],
                "label": option["label"],
                "price": option["price"],
                "default": option["is_default"] == 1,
            })
        groups.append({
            "key": group["id"],
            "code": group["code"],
            "title": group["title"],
            "type": group["type"],
            "max": group["max_choices"],
            "choices": choices,
        })
    return groups


# turn a dish row into a dict with its options
def dish_to_dict(row):
    return {
        "id": row["id"],
        "restaurant_id": row["restaurant_id"],
        "name": row["name"],
        "category": row["category"],
        "price": row["price"],
        "description": row["description"],
        "calories": row["calories"],
        "vegetarian": row["vegetarian"] == 1,
        "available": row["available"] == 1,
        "options": get_option_groups(row["id"]),
    }


# find one available dish of one restaurant, or None (pricing uses this)
def find_dish(dish_id, restaurant_id):
    return get_db().execute(
        "SELECT * FROM dishes WHERE id = ? AND restaurant_id = ? AND available = 1",
        (dish_id, restaurant_id)).fetchone()


# all open restaurants, with optional ?q= search and ?cuisine= filter
@menu_bp.get("/api/restaurants")
def list_restaurants():
    search = request.args.get("q", "").strip()
    cuisine = request.args.get("cuisine", "").strip()

    sql = "SELECT * FROM restaurants WHERE active = 1"
    values = []
    if search != "":
        sql = sql + " AND (name LIKE ? OR cuisine LIKE ?)"
        values.append("%" + search + "%")
        values.append("%" + search + "%")
    if cuisine != "":
        sql = sql + " AND cuisine LIKE ?"
        values.append("%" + cuisine + "%")
    sql = sql + " ORDER BY name"

    rows = get_db().execute(sql, values).fetchall()
    result = []
    for row in rows:
        result.append(restaurant_to_dict(row))
    return jsonify(result)


# one restaurant and its dishes in sections, with optional ?veg=1
@menu_bp.get("/api/restaurants/<restaurant_id>/menu")
def get_menu(restaurant_id):
    db = get_db()
    restaurant = db.execute(
        "SELECT * FROM restaurants WHERE id = ? AND active = 1", (restaurant_id,)).fetchone()
    if restaurant is None:
        return error("Restaurant not found", 404)

    sql = "SELECT * FROM dishes WHERE restaurant_id = ? AND available = 1"
    if request.args.get("veg") == "1":
        sql = sql + " AND vegetarian = 1"
    dish_rows = db.execute(sql + " ORDER BY id", (restaurant_id,)).fetchall()

    # put each dish in the list of its category
    by_category = {}
    for row in dish_rows:
        category = row["category"]
        if category not in by_category:
            by_category[category] = []
        by_category[category].append(dish_to_dict(row))

    # sections in the fixed order, then any other category
    sections = []
    for category in CATEGORY_ORDER:
        if category in by_category:
            sections.append({"category": category, "dishes": by_category[category]})
    for category in by_category:
        if category not in CATEGORY_ORDER:
            sections.append({"category": category, "dishes": by_category[category]})

    return jsonify({"restaurant": restaurant_to_dict(restaurant), "sections": sections})


# one dish with its options
@menu_bp.get("/api/dishes/<dish_id>")
def get_dish(dish_id):
    row = get_db().execute("SELECT * FROM dishes WHERE id = ?", (dish_id,)).fetchone()
    if row is None:
        return error("Dish not found", 404)
    return jsonify(dish_to_dict(row))
