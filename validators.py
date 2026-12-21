# validators (Mariam)
# checks on what the customer types at checkout
# each check returns an error message or None when it is fine

phone_symbols = [" ", "-", "+"]
name_symbols = [" ", "-", "'"]


# the name must have 2 to 40 letters
def check_name(name):
    if type(name) is not str or name.strip() == "":
        return "Name is required"
    name = name.strip()
    letters = 0
    for letter in name:
        if letter.isalpha():
            letters += 1
        elif letter not in name_symbols:
            return "Name can only contain letters and symbols"
    if letters < 2 or letters > 40 or len(name) > 40:
        return "Name must be 2 to 40 letters"
    return None


# the phone must have 8 to 18 digits
def check_phone(phone):
    if type(phone) is not str or phone.strip() == "":
        return "Phone is required"
    phone = phone.strip()
    digit_count = 0
    for i in range(len(phone)):
        digit = phone[i]
        if digit == "+" and i > 0:
            return "The + sign can only be at the start of the phone number"
        if digit.isdigit():
            digit_count += 1
        elif digit not in phone_symbols:
            return "Phone can only contain digits, + , spaces and dashes"
    if digit_count < 8 or digit_count > 18:
        return "Phone must have 8 to 18 digits"
    return None


# the mode must be Delivery or Pickup
def check_mode(mode):
    if mode != "Delivery" and mode != "Pickup":
        return "Mode must be Delivery or Pickup"
    return None


# pickup orders do not need an address
def check_address(address, mode="Delivery"):
    if mode == "Pickup":
        return None
    if type(address) is not str:
        return "Address is required for delivery (at least 5 characters)"
    address = address.strip()
    if len(address) < 5:
        return "Address is required for delivery (at least 5 characters)"
    if len(address) > 200:
        return "Address is too long (200 characters max)"
    return None


# run all the checks, returns the first problem or None
def check_customer(data):
    if type(data) is not dict:
        return "Send the order as JSON"
    mode = data.get("mode", "Delivery")

    name_error = check_name(data.get("customer_name"))
    if name_error is not None:
        return name_error
    phone_error = check_phone(data.get("phone"))
    if phone_error is not None:
        return phone_error
    mode_error = check_mode(mode)
    if mode_error is not None:
        return mode_error
    address_error = check_address(data.get("address"), mode)
    if address_error is not None:
        return address_error
    return None
