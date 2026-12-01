"""Build the host-level training set. Run from backend/:  python -m ml.preprocessing

Sources
- PhiUSIIL (raw `URL` + `label` only; page-derived columns ignored)
- Tranco top-1M list (extra legitimate hosts, incl. subdomains and no `www.`)

Why: in PhiUSIIL every legitimate URL has an empty path and nearly all start with `www.`, so a model
trained on full URLs learns those artefacts (it flagged github.com/login as phishing). We therefore
normalise every URL to `https://host` (www stripped) and use host-level features only.
"""
import json

import pandas as pd
from sklearn.model_selection import train_test_split

from app.config import PROCESSED_DIR, ROOT_DIR
from app.services.feature_extractor import ML_FEATURE_NAMES, ml_features, normalize_host_url

RAW_CSV = ROOT_DIR / "dataset" / "raw" / "extracted" / "PhiUSIIL_Phishing_URL_Dataset.csv"
TRANCO_CSV = ROOT_DIR / "dataset" / "raw" / "tranco" / "top-1m.csv"
TRANCO_SAMPLE = 120_000
SEED = 42

# Verified against the data: original 0 = phishing, 1 = legitimate.  Internal: PHISHING = 1, LEGITIMATE = 0
LABEL_MAPPING = {0: 1, 1: 0}


def build() -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    raw = pd.read_csv(RAW_CSV, usecols=["URL", "label"])
    stats = {
        "raw_rows": int(len(raw)),
        "missing_values": int(raw.isna().sum().sum()),
        "duplicate_count": int(raw.duplicated(subset="URL").sum()),
    }
    raw = raw.dropna()
    phi = pd.DataFrame({
        "URL": raw["URL"].astype(str).str.strip().map(normalize_host_url),
        "is_phishing": raw["label"].map(LABEL_MAPPING).astype(int),
        "source": "phiusiil",
    })

    tr = pd.read_csv(TRANCO_CSV, header=None, names=["rank", "domain"])
    # keep every subdomain host (legit subdomains are rare in PhiUSIIL) plus a random sample of the rest
    has_sub = tr["domain"].str.count(r"\.") >= 2
    tr = pd.concat([tr[has_sub], tr[~has_sub].sample(TRANCO_SAMPLE, random_state=SEED)])
    tranco = pd.DataFrame({
        "URL": ("https://" + tr["domain"].astype(str).str.lower()).map(normalize_host_url),
        "is_phishing": 0,
        "source": "tranco",
    })

    data = pd.concat([phi, tranco], ignore_index=True)
    data = data[data["URL"] != ""]
    stats["rows_before_host_dedup"] = int(len(data))

    # hosts seen with both labels are ambiguous -> drop; then one row per host
    conflict = data.groupby("URL")["is_phishing"].nunique()
    conflict_hosts = conflict[conflict > 1].index
    stats["conflicting_label_hosts"] = int(len(conflict_hosts))
    data = data[~data["URL"].isin(conflict_hosts)].drop_duplicates(subset="URL").reset_index(drop=True)

    feats = pd.DataFrame([ml_features(u) for u in data["URL"]], columns=ML_FEATURE_NAMES)
    data = pd.concat([data, feats], axis=1)

    # stratified 70/15/15
    train, temp = train_test_split(data, test_size=0.30, stratify=data["is_phishing"], random_state=SEED)
    val, test = train_test_split(temp, test_size=0.50, stratify=temp["is_phishing"], random_state=SEED)
    data["split"] = "train"
    data.loc[val.index, "split"] = "val"
    data.loc[test.index, "split"] = "test"
    data.to_csv(PROCESSED_DIR / "features.csv", index=False)

    n_ph = int(data["is_phishing"].sum())
    stats.update(
        total_samples=int(len(data)),
        phishing_samples=n_ph,
        legitimate_samples=int(len(data) - n_ph),
        class_distribution={"phishing": n_ph, "legitimate": int(len(data) - n_ph)},
        source_counts={f"{s}_{'phishing' if p else 'legitimate'}": int(c)
                       for (s, p), c in data.groupby(["source", "is_phishing"]).size().items()},
        split_sizes=data["split"].value_counts().to_dict(),
        feature_names=ML_FEATURE_NAMES,
    )
    (PROCESSED_DIR / "dataset_stats.json").write_text(json.dumps(stats, indent=2))
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    build()
