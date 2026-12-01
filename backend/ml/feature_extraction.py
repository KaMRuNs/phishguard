"""Training-side entry point for feature extraction.

The implementation lives in app/services/feature_extractor.py so that training
and inference share exactly one code path.
"""
from app.services.feature_extractor import FEATURE_NAMES, FEATURE_VERSION, extract_features  # noqa: F401
