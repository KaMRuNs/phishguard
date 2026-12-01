"""Safe URL string validation. Only parses text; never fetches anything."""
from urllib.parse import urlsplit


def validate_url_string(url: str) -> str:
    """Return the cleaned URL or raise ValueError describing why it is rejected."""
    if not url or not url.strip():
        raise ValueError("URL must not be empty")
    url = url.strip()
    if len(url) > 2048:
        raise ValueError("URL is too long (max 2048 characters)")
    if any(ord(c) < 32 or ord(c) == 127 for c in url):
        raise ValueError("Control characters are not allowed")
    if any(c.isspace() for c in url):
        raise ValueError("Whitespace is not allowed")
    try:
        parsed = urlsplit(url)
        _ = parsed.port  # validates the port
    except ValueError:
        raise ValueError("Malformed URL")
    if parsed.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URL strings are supported")
    if not parsed.hostname:
        raise ValueError("A hostname is required")
    if parsed.username is not None or parsed.password is not None:
        raise ValueError("Embedded credentials are not supported")
    return url
