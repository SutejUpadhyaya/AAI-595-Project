"""Text cleanup shared by training (final_model.ipynb) and the API.

The same function has to run in both places, otherwise the model sees
different text in the app than it was trained on.
"""
import re

EMAIL = re.compile(r"<email_address>|\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
URL = re.compile(
    r"<url>|https?://\S*|www\.\S+"
    r"|\b(?:[a-z0-9-]+\.)+(?:com|net|org|info|biz|top|xyz|online|site|shop|club|live|link|app|me|co|io|ly|gd|cc|"
    r"us|uk|in|au|ca|de|fr|es|it|nl|za|ng|ke|ru|cn|gov|edu)\b(?:/\S*)?"
)
PHONE = re.compile(r"<phone_number>|\+?\(?\d[\d\s().-]{7,}\d")
MONEY = re.compile(r"[$£€₹₦]\s?\d[\d,.]*|\b(?:usd|eur|gbp|inr|rs\.?)\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:usd|eur|gbp|inr)\b")
NUMBER = re.compile(r"<number>|\d+")

# what each placeholder means, used when explaining a prediction
TOKEN_NAMES = {
    "urltoken": "[link]",
    "emailtoken": "[email address]",
    "phonetoken": "[phone number]",
    "moneytoken": "[money amount]",
    "numtoken": "[number]",
}


def normalize(text):
    """Lowercase and replace links, emails, phones, money and numbers with placeholders."""
    text = str(text).lower().replace("’", "'")
    # only the AI-written training emails start with "Subject:", so it would leak the source
    text = re.sub(r"^\s*subject:\s*", "", text)
    text = EMAIL.sub(" emailtoken ", text)
    text = URL.sub(" urltoken ", text)
    text = MONEY.sub(" moneytoken ", text)
    text = PHONE.sub(" phonetoken ", text)
    text = NUMBER.sub(" numtoken ", text)
    return re.sub(r"\s+", " ", text).strip()
