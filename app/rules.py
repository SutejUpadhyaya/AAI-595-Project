import re

URGENCY_WORDS = [
    "urgent", "immediately", "act now", "verify your account",
    "suspended", "limited time", "expires", "act fast",
    "final notice", "warning",
]

MONEY_WORDS = [
    "wire transfer", "gift card", "bitcoin", "crypto", "prize",
    "winner", "claim your", "refund", "payment required",
]

CREDENTIAL_WORDS = [
    "password", "ssn", "social security", "otp", "one-time code",
    "verification code", "pin number", "login", "credit card number",
]

URL_SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd"]

BRAND_NAMES = ["paypal", "amazon", "google", "microsoft", "apple", "bank"]

LEET_MAP = {"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t"}


def find_matches(text, word_list):
    text_lower = text.lower()
    return [word for word in word_list if word in text_lower]


def extract_urls(text):
    return re.findall(r"https?://\S+|www\.\S+", text)


def get_domain(url):
    domain = re.sub(r"^https?://", "", url)
    domain = domain.split("/")[0]
    return domain.lower()


def is_ip_address(domain):
    host = domain.split(":")[0]
    return bool(re.match(r"^\d+\.\d+\.\d+\.\d+$", host))


def is_shortener(domain):
    host = domain.split(":")[0]
    return host in URL_SHORTENERS


def normalize_leet(text):
    return "".join(LEET_MAP.get(char, char) for char in text)


def find_lookalike_brand(domain):
    host = domain.split(":")[0]
    name_part = host.split(".")[0]
    normalized = normalize_leet(name_part)
    for brand in BRAND_NAMES:
        if brand in normalized and brand not in name_part:
            return brand
    return None


def check_link(url):
    flags = []
    domain = get_domain(url)

    if is_ip_address(domain):
        flags.append(f"raw IP address link ({domain})")

    if is_shortener(domain):
        flags.append(f"shortened link ({domain})")

    brand = find_lookalike_brand(domain)
    if brand:
        flags.append(f"looks like a fake {brand} link ({domain})")

    return flags


def score_message(text, model_probability):
    urgency_hits = find_matches(text, URGENCY_WORDS)
    money_hits = find_matches(text, MONEY_WORDS)
    cred_hits = find_matches(text, CREDENTIAL_WORDS)
    urls = extract_urls(text)

    link_flags = []
    for url in urls:
        link_flags += check_link(url)

    reasons = []
    if urgency_hits:
        reasons.append("uses urgency language: " + ", ".join(urgency_hits))
    if money_hits:
        reasons.append("mentions money or prizes: " + ", ".join(money_hits))
    if cred_hits:
        reasons.append("asks for sensitive info: " + ", ".join(cred_hits))
    if link_flags:
        reasons.append("suspicious link: " + ", ".join(link_flags))

    rule_score = len(urgency_hits) + len(money_hits) + len(cred_hits) * 2 + len(link_flags) * 2
    rule_score = min(rule_score * 10, 100)

    final_score = round(0.7 * (model_probability * 100) + 0.3 * rule_score)
    final_score = max(0, min(100, final_score))

    if final_score >= 70:
        label = "High"
    elif final_score >= 40:
        label = "Medium"
    else:
        label = "Low"

    return {
        "score": final_score,
        "label": label,
        "reasons": reasons,
        "flagged_words": urgency_hits + money_hits + cred_hits,
        "urls": urls,
    }


if __name__ == "__main__":
    scam = "URGENT: your account is suspended. Verify your password now at http://paypa1-secure.com"
    normal = "hey, are we still on for dinner tomorrow at 7?"

    print("scam message:")
    print(score_message(scam, model_probability=0.95))
    print()
    print("normal message:")
    print(score_message(normal, model_probability=0.02))
