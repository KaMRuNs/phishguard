// Mirrors ML_FEATURE_NAMES in backend/app/services/feature_extractor.py
export const ML_FEATURE_NAMES = new Set([
  "url_length",
  "domain_length",
  "ip_address_flag",
  "num_dots",
  "num_hyphens",
  "num_underscores",
  "num_digits",
  "digit_ratio",
  "subdomain_count",
  "suspicious_keyword_count",
  "url_entropy",
  "tld_length",
  "is_url_shortener",
  "has_port",
  "domain_hyphen_count",
  "domain_digit_count",
]);

export const RULE_INFO = {
  ip_address_host: {
    weight: 3,
    text: "Uses a number address instead of a website name",
  },
  at_symbol: {
    weight: 2,
    text: 'Contains "@", which can hide the real destination',
  },
  many_subdomains: {
    weight: 2,
    text: "Lots of extra parts before the real site name",
  },
  url_shortener: {
    weight: 2,
    text: "A link shortener hides where it really goes",
  },
  many_suspicious_keywords: {
    weight: 2,
    text: "Uses words scammers like (login, verify, account, secure…)",
  },
  suspicious_keywords: {
    weight: 1,
    text: "Uses words scammers like (login, verify, account, secure…)",
  },
  missing_https: {
    weight: 1,
    text: "Doesn't use a secure (https) connection",
  },
  long_url: {
    weight: 1,
    text: "Unusually long link",
  },
  many_hyphens_in_domain: {
    weight: 1,
    text: "Site name has many dashes, which is common in fakes",
  },
  non_standard_port: {
    weight: 1,
    text: "Uses an unusual port number",
  },
  high_entropy: {
    weight: 1,
    text: "Looks like random characters",
  },
  heavy_encoding: {
    weight: 1,
    text: "Contains a lot of disguised (encoded) characters",
  },
  double_slash_in_path: {
    weight: 1,
    text: 'Contains a redirect trick ("//")',
  },
};

export const RULE_STATUS_LABELS = {
  clean: "No rules fired",
  low_concern: "Minor signs",
  suspicious: "Several signs",
};

export const ADVICE_BY_LEVEL = {
  high: [
    "Don't click it or enter any details.",
    "If it claims to be a company, go to the company's site by typing the address yourself.",
    "Report or delete the message it came in.",
  ],
  medium: [
    "Check the bolded site name carefully. Is it exactly the site you expect?",
    "Don't enter passwords or payment details unless you're sure.",
    "If in doubt, go to the site directly instead.",
  ],
  low: [
    "Still check that the sender is someone you trust.",
    "Make sure the bolded site name is the one you expect.",
  ],
};

export const FEATURE_META = {
  url_length: { label: "Link length", hint: "Long links can hide things" },
  domain_length: { label: "Site name length", hint: "" },
  path_length: { label: "Path length", hint: "Part after the site name" },
  query_length: { label: "Query length", hint: 'Part after "?"' },
  https_flag: { label: "Uses https", hint: "1 = yes" },
  ip_address_flag: { label: "Number address", hint: "1 = site is an IP" },
  num_dots: { label: "Dots", hint: "" },
  num_hyphens: { label: "Dashes", hint: "" },
  num_underscores: { label: "Underscores", hint: "" },
  num_digits: { label: "Digits", hint: "" },
  digit_ratio: { label: "Share of digits", hint: "" },
  has_at_symbol: { label: 'Has "@"', hint: "" },
  subdomain_count: { label: "Extra name parts", hint: "e.g. a.b.site.com = 2" },
  suspicious_keyword_count: { label: "Scam words", hint: "login, verify, …" },
  url_entropy: { label: "Randomness", hint: "Higher = more random-looking" },
  num_slashes: { label: "Slashes", hint: "" },
  num_query_params: { label: "Query parameters", hint: "" },
  num_special_chars: { label: "Unusual characters", hint: "" },
  num_percent_encoded: { label: "Encoded characters", hint: "e.g. %20" },
  tld_length: { label: "Ending length", hint: ".com = 3" },
  is_url_shortener: { label: "Link shortener", hint: "" },
  has_port: { label: "Port number", hint: "" },
  domain_hyphen_count: { label: "Dashes in site name", hint: "" },
  domain_digit_count: { label: "Digits in site name", hint: "" },
  has_double_slash_in_path: { label: '"//" in path', hint: "" },
};

export function buildReasonChips(result) {
  const triggered = result.rule_based?.triggered_rules || [];
  const warnings = result.rule_based?.warnings || [];

  const seenKeyword = new Set();
  const ruleItems = [];

  triggered.forEach((id, idx) => {
    if (id === "suspicious_keywords" || id === "many_suspicious_keywords") {
      if (seenKeyword.has("kw")) return;
      seenKeyword.add("kw");
      const weight = triggered.includes("many_suspicious_keywords") ? 2 : 1;
      ruleItems.push({ weight, text: RULE_INFO[id].text });
      return;
    }
    const info = RULE_INFO[id];
    ruleItems.push({
      weight: info ? info.weight : 1,
      text: info ? info.text : warnings[idx] || id,
    });
  });

  ruleItems.sort((a, b) => b.weight - a.weight);
  const topRules = ruleItems.slice(0, 4).map((r) => ({ text: r.text, tone: "warning" }));

  const models = Object.values(result.prediction || {});
  const probs = models.map((m) => m.probability);
  const topProb = probs.length ? Math.round(Math.max(...probs) * 100) : 0;
  const votes = models.filter((m) => m.label === "phishing").length;

  const chips = [];
  if (topRules.length === 0) {
    chips.push({ text: "No rule-based warning signs.", tone: "neutral" });
  } else {
    chips.push(...topRules);
  }

  if (votes > 0 && votes < models.length) {
    chips.push({ text: "Our two models disagree.", tone: "warning" });
  }

  chips.push({
    text: `Our AI models rate it ${topProb}% likely phishing`,
    tone: "supporting",
    supporting: true,
  });

  return chips;
}

export function buildLocalSummary(result) {
  const level = result.risk_level;
  const chips = buildReasonChips(result);
  const ruleReasons = chips.filter((c) => c.tone === "warning").map((c) => c.text.toLowerCase());
  const advice = ADVICE_BY_LEVEL[level] || ADVICE_BY_LEVEL.low;

  const opener =
    level === "high"
      ? "This link shows strong warning signs of phishing."
      : level === "medium"
        ? "This link has some warning signs and should be treated with caution."
        : "No obvious warning signs were found in this link's text, though that does not guarantee it is safe.";

  const reasonText =
    ruleReasons.length > 0
      ? ` Key signs: ${ruleReasons.slice(0, 3).join("; ")}.`
      : "";

  return `${opener}${reasonText} ${advice[0]}`;
}
