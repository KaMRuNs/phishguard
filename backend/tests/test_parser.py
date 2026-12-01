import pytest

from app.services.url_parser import validate_url_string


@pytest.mark.parametrize("url", [
    "", "   ", "ftp://example.com", "https://", "https://user:password@example.com",
    "http://exa mple.com", "javascript:alert(1)", "https://example.com/\x00", "http://[::1", "http://a.com:99999",
])
def test_rejects(url):
    with pytest.raises(ValueError):
        validate_url_string(url)


def test_accepts():
    assert validate_url_string("https://example.com/login") == "https://example.com/login"
