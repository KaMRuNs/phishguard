"""Hand-written unseen URL test. Run: python -m ml.unseen_test

URLs are analysed as text only (never requested). Phishing-style URLs are synthetic
examples built on made-up domains; legitimate ones are well-known sites, deliberately
including shapes the dataset under-represents (no `www.`, login paths, subdomains, http).
"""
import pandas as pd

from app.config import RESULTS_DIR
from app.services import ml_detector, rule_detector, safety_analyzer
from app.services.feature_extractor import extract_features

LEGIT = [
    "https://github.com/login", "https://accounts.google.com/signin/v2/identifier",
    "https://login.microsoftonline.com/common/oauth2/authorize", "https://en.wikipedia.org/wiki/Phishing",
    "https://stackoverflow.com/questions/12345/how-to-parse-urls", "https://mail.google.com/mail/u/0/#inbox",
    "https://www.paypal.com/signin", "https://appleid.apple.com/account", "https://docs.python.org/3/library/urllib.parse.html",
    "https://www.amazon.com/gp/css/order-history", "https://news.ycombinator.com/item?id=1", "https://developer.mozilla.org/en-US/docs/Web/HTTP",
    "https://www.bbc.co.uk/news/world", "http://example.com/", "https://example.org/account/update",
    "https://support.microsoft.com/en-us/account-billing", "https://www.irs.gov/payments", "https://pypi.org/project/scikit-learn/",
    "https://reddit.com/r/learnpython", "https://web.whatsapp.com/",
]
PHISH = [
    "http://paypal-secure-login.verify-account.example-host.tk/update?id=8841",
    "http://192.168.44.12/secure/signin/account/verify.php", "https://login-microsoft365.account-verify.xyz/auth/password",
    "http://bit.ly/3xAbc9Z", "https://secure-banking-update.com-signin.top/login?session=a8f3b2c1d9e4",
    "http://apple-id-locked.support-verify-account.info/confirm/billing", "https://netflix-billing-update.weebly-sites.cf/signin",
    "http://123.45.67.89:8080/webscr/login/paypal", "https://amazon.account-suspended.verify-now.club/password/reset?token=Zx9Qw3Lm2",
    "http://user@secure-login-bank.example-fake.ru/verify", "https://dropbox-share-doc.web.app/login",
    "https://chase-online-banking.signin-secure.site/account/update/confirm",
    "http://0x7f000001/login/verify/account", "https://faceb00k-security-check.gq/login.php?u=1&p=2&r=%2Fhome%2F",
    "https://my-wallet-authenticate.pages.dev/secure/signin", "http://update-your-account-now.example-fake.tk//verify//password",
    "https://sso-office365-login.firebaseapp.com/", "https://hdfc-netbanking-verify.000webhostapp.com/login/update",
    "http://secure.account.verify.signin.login.example-fake.biz/", "https://dhl-parcel-confirm.icu/track?id=99182736&verify=1",
]


def main() -> None:
    rows = []
    for label, urls in (("legitimate", LEGIT), ("phishing", PHISH)):
        for u in urls:
            f = extract_features(u)
            pred = ml_detector.predict(u)
            rules = rule_detector.detect_rules(f)
            risk = safety_analyzer.assess(pred, rules)["risk_level"]
            rows.append({
                "url": u, "actual": label,
                "lr": pred["logistic_regression"]["label"], "lr_p": pred["logistic_regression"]["probability"],
                "rf": pred["random_forest"]["label"], "rf_p": pred["random_forest"]["probability"],
                "rules": rules["status"], "risk_level": risk,
            })
    df = pd.DataFrame(rows)
    RESULTS_DIR.mkdir(exist_ok=True)
    df.to_csv(RESULTS_DIR / "unseen_test.csv", index=False)

    print(f"{len(df)} URLs ({len(LEGIT)} legitimate, {len(PHISH)} phishing-style)\n")
    for m in ("lr", "rf"):
        acc = (df[m] == df["actual"]).mean()
        fp = ((df[m] == "phishing") & (df.actual == "legitimate")).sum()
        fn = ((df[m] == "legitimate") & (df.actual == "phishing")).sum()
        print(f"{m.upper()}: accuracy {acc:.0%}, false positives {fp}/{len(LEGIT)}, false negatives {fn}/{len(PHISH)}")
    flagged = df.risk_level.isin(["medium", "high"])
    print(f"Combined risk (medium/high = flagged): legit flagged {flagged[df.actual=='legitimate'].sum()}/{len(LEGIT)}, "
          f"phishing flagged {flagged[df.actual=='phishing'].sum()}/{len(PHISH)}\n")
    wrong = df[(df.lr != df.actual) | (df.rf != df.actual)]
    print("Misclassified by at least one model:")
    print(wrong[["url", "actual", "lr", "lr_p", "rf", "rf_p", "risk_level"]].to_string(index=False, max_colwidth=60))


if __name__ == "__main__":
    main()
