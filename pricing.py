# pricing (Mohamed)
# works out every price on the server so nobody can change a price in the browser
#   subtotal = each dish price plus its options, times the quantity
#   offer    = the restaurant's own deal (percent off or free delivery)
#   promo    = the promo code discount
#   delivery = the restaurant's fee (zero for pickup or free delivery)
#   service  = 3 percent of the subtotal, at least 50 cents and at most 3 dollars
#   tax      = 8 percent of (subtotal - offer - promo)
#   total    = (subtotal - offer - promo) + delivery + service + tip + tax

from db import get_db
from menu import find_dish
from promos import check_promo

TAX_RATE = 0.08
SERVICE_RATE = 0.03
SERVICE_MIN = 0.50
SERVICE_MAX = 3.00
MAX_QTY = 20
MAX_TIP = 50


# round to 2 decimals (the tiny number stops wrong rounding)
def money(amount):
    return round(amount + 1e-9, 2)


# add up the options picked for one dish
# chosen looks like {"meal": ["meal"], "extras": ["cheese"]}
# returns (extra price, text for the receipt, error message)
def price_options(dish_id, chosen):
    if chosen is None:
        chosen = {}
    if not isinstance(chosen, dict):
        return 0, "", "options must look like {\"group\": [\"choice\"]}"

    db = get_db()
    extra = 0
    labels = []

    for code in chosen:
        picked = chosen[code]
        if not isinstance(picked, list):
            return 0, "", "options for '" + code + "' must be a list"

        # find the group of this dish with that code
        group = db.execute(
            "SELECT option_groups.* FROM option_groups "
            "JOIN dish_option_groups ON dish_option_groups.group_id = option_groups.id "
            "WHERE dish_option_groups.dish_id = ? AND option_groups.code = ?",
            (dish_id, code)).fetchone()
        if group is None:
            return 0, "", "This dish has no '" + code + "' options"

        if group["type"] == "one" and len(picked) > 1:
            return 0, "", "Pick only one choice for " + group["title"]
        if group["max_choices"] is not None and len(picked) > group["max_choices"]:
            return 0, "", "Pick at most " + str(group["max_choices"]) + " for " + group["title"]

        for option_id in picked:
            option = db.execute(
                "SELECT * FROM options WHERE group_id = ? AND option_id = ?",
                (group["id"], str(option_id))).fetchone()
            if option is None:
                return 0, "", "'" + str(option_id) + "' is not a choice in " + group["title"]
            extra = extra + option["price"]
            if option["price"] > 0:
                labels.append(option["label"])

    return extra, ", ".join(labels), None


# work out the full price of an order
# returns (result, None) or (None, "error message")
def price_order(data):
    db = get_db()

    # the restaurant
    restaurant = db.execute(
        "SELECT * FROM restaurants WHERE id = ? AND active = 1", (data.get("restaurant_id"),)).fetchone()
    if restaurant is None:
        return None, "This restaurant is closed or doesn't exist"

    # every item in the bag
    items = data.get("items")
    if not isinstance(items, list) or len(items) == 0:
        return None, "Your bag is empty"

    lines = []
    subtotal = 0
    for item in items:
        if not isinstance(item, dict):
            return None, "Each item must be an object"

        dish = find_dish(item.get("dish_id"), restaurant["id"])
        if dish is None:
            return None, "Item '" + str(item.get("dish_id")) + "' isn't on this restaurant's menu"

        qty = item.get("qty", 1)
        if not isinstance(qty, int) or qty < 1 or qty > MAX_QTY:
            return None, "Quantity must be a whole number from 1 to " + str(MAX_QTY)

        extra, choices_text, problem = price_options(dish["id"], item.get("options"))
        if problem is not None:
            return None, dish["name"] + ": " + problem

        unit_price = max(0, dish["price"] + extra)
        subtotal = subtotal + unit_price * qty
        lines.append({
            "dish_id": dish["id"],
            "name": dish["name"],
            "qty": qty,
            "unit_price": money(unit_price),
            "line_total": money(unit_price * qty),
            "choices": choices_text,
            "note": str(item.get("note", ""))[:120],
        })

    # minimum order
    if subtotal < restaurant["min_order"]:
        return None, "Minimum order for " + restaurant["name"] + " is $%.2f" % restaurant["min_order"]

    # delivery fee and the restaurant's own offer
    mode = data.get("mode", "Delivery")
    delivery_fee = restaurant["delivery_fee"]
    if mode == "Pickup":
        delivery_fee = 0
    if restaurant["offer_type"] == "freedel":
        delivery_fee = 0

    offer_discount = 0
    if restaurant["offer_type"] == "pct":
        offer_discount = subtotal * restaurant["offer_value"] / 100
    after_offer = subtotal - offer_discount

    # promo code
    promo_code = data.get("promo_code")
    promo_discount = 0
    promo_message = ""
    if promo_code:
        promo = check_promo(promo_code, subtotal, after_offer)
        if not promo["found"]:
            return None, promo["message"]
        promo_message = promo["message"]
        if promo["ok"]:
            promo_discount = min(promo["discount"], after_offer)
            if promo["free_delivery"]:
                delivery_fee = 0
            promo_code = promo_code.strip().upper()
        else:
            promo_code = None

    # service fee, tip, tax and total
    service_fee = subtotal * SERVICE_RATE
    if service_fee < SERVICE_MIN:
        service_fee = SERVICE_MIN
    if service_fee > SERVICE_MAX:
        service_fee = SERVICE_MAX

    tip = data.get("tip", 0)
    if not isinstance(tip, (int, float)) or tip < 0 or tip > MAX_TIP:
        return None, "Tip must be between $0 and $" + str(MAX_TIP)
    if mode == "Pickup":
        tip = 0

    taxable = max(0, subtotal - offer_discount - promo_discount)
    tax = taxable * TAX_RATE
    total = taxable + delivery_fee + service_fee + tip + tax

    result = {
        "restaurant_id": restaurant["id"],
        "restaurant_name": restaurant["name"],
        "mode": mode,
        "items": lines,
        "subtotal": money(subtotal),
        "offer_discount": money(offer_discount),
        "offer_label": restaurant["offer_label"],
        "promo_code": promo_code,
        "promo_discount": money(promo_discount),
        "promo_message": promo_message,
        "delivery_fee": money(delivery_fee),
        "service_fee": money(service_fee),
        "tip": money(tip),
        "tax": money(tax),
        "total": money(total),
    }
    return result, None
