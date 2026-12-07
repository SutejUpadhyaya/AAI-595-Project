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

BRAND_NAMES = ["paypal", "amazon", "google", "microsoft", "apple", "netflix", "usps", "fedex"]

LEET_MAP = {"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t"}

# a fake-brand or raw IP link is at least Medium risk, whatever the model says
BAD_LINK_MIN_SCORE = 40


def find_matches(text, word_list):
    # whole words only (plural allowed), so "otp" does not match "hotpot"
    text_lower = text.lower()
    return [w for w in word_list if re.search(rf"\b{re.escape(w)}s?\b", text_lower)]


def extract_urls(text):
    urls = re.findall(r"https?://\S+|www\.\S+", text, flags=re.IGNORECASE)
    return [url.rstrip(".,;:!?)\"'") for url in urls]


def get_host(url):
    host = re.sub(r"^https?://", "", url.lower())
    host = re.split(r"[/?#]", host)[0]
    # in "http://paypal.com@evil.com" the real host is evil.com
    return host.split("@")[-1].split(":")[0]


def is_ip_address(host):
    return bool(re.match(r"^\d+\.\d+\.\d+\.\d+$", host))


def normalize_leet(text):
    return "".join(LEET_MAP.get(char, char) for char in text)


def find_lookalike_brand(host):
    """paypa1.com, paypal-secure.com and paypal.evil.com are fake. paypal.com and amazon.co.uk are not."""
    labels = host.split(".")
    # the name someone registered: "amazon" in www.amazon.com and in amazon.co.uk
    if len(labels) >= 3 and labels[-2] in ("co", "com", "org", "gov"):
        registered = labels[-3]
    else:
        registered = labels[-2] if len(labels) >= 2 else host
    if registered in BRAND_NAMES:
        return None

    for part in re.split(r"[.-]", host):
        if normalize_leet(part) in BRAND_NAMES:
            return normalize_leet(part)
    return None


def check_link(url):
    """Returns (reasons, is_bad). Shorteners are worth mentioning but plenty are legit."""
    host = get_host(url)
    if is_ip_address(host):
        return [f"raw IP address link ({host})"], True
    if host in URL_SHORTENERS:
        return [f"shortened link ({host})"], False
    brand = find_lookalike_brand(host)
    if brand:
        return [f"looks like a fake {brand} link ({host})"], True
    return [], False


def check_rules(text):
    urgency = find_matches(text, URGENCY_WORDS)
    money = find_matches(text, MONEY_WORDS)
    credentials = find_matches(text, CREDENTIAL_WORDS)
    urls = extract_urls(text)

    link_flags, bad_link = [], False
    for url in urls:
        flags, is_bad = check_link(url)
        link_flags += flags
        bad_link = bad_link or is_bad

    reasons = []
    if urgency:
        reasons.append("uses urgency language: " + ", ".join(urgency))
    if money:
        reasons.append("mentions money or prizes: " + ", ".join(money))
    if credentials:
        reasons.append("mentions sensitive info: " + ", ".join(credentials))
    if link_flags:
        reasons.append("suspicious link: " + ", ".join(link_flags))

    points = len(urgency) + len(money) + len(credentials) * 2 + len(link_flags) * 2
    return {
        "reasons": reasons,
        "flagged_words": urgency + money + credentials,
        "urls": urls,
        "bad_link": bad_link,
        "points": min(points * 10, 100),
    }


def rule_score(text):
    """0-100 from the rules alone. Only used in final_model.ipynb to test if rules help the score."""
    return check_rules(text)["points"]


def score_message(text, model_probability):
    """The model sets the score. Rules give the reasons, and a bad link sets a minimum."""
    rules = check_rules(text)
    score = round(model_probability * 100)
    if rules["bad_link"]:
        score = max(score, BAD_LINK_MIN_SCORE)

    label = "High" if score >= 70 else "Medium" if score >= 40 else "Low"
    return {
        "score": score,
        "label": label,
        "reasons": rules["reasons"],
        "flagged_words": rules["flagged_words"],
        "urls": rules["urls"],
    }
