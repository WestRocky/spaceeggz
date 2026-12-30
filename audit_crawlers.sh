#!/usr/bin/env bash
set -uo pipefail

BASE_URL="${1:-https://spaceeggz.com}"
FAILURES=0

TMP_HDR=$(mktemp)
TMP_BODY=$(mktemp)
trap 'rm -f "$TMP_HDR" "$TMP_BODY"' EXIT

pass() { printf "  [PASS] %s\n" "$1"; }
fail() { printf "  [FAIL] %s\n" "$1"; FAILURES=$((FAILURES + 1)); }

fetch() {
  local url="$1"
  : > "$TMP_HDR"
  : > "$TMP_BODY"
  curl -sS -L --max-time 15 -D "$TMP_HDR" -o "$TMP_BODY" -w "%{http_code}" "$url"
}

get_content_type() {
  awk 'tolower($0) ~ /^content-type:/ {sub(/^[^:]+:[[:space:]]*/, ""); sub(/\r$/, ""); ct=$0} END{print ct}' "$TMP_HDR"
}

check_manifest() {
  local path="$1"
  local expected_ct_regex="$2"
  local required_pattern="$3"
  local url="${BASE_URL}${path}"

  printf "\n=== Manifest: %s ===\n" "$url"
  local code
  code=$(fetch "$url")
  local ct
  ct=$(get_content_type)

  [[ "$code" == "200" ]] && pass "HTTP $code" || fail "Expected HTTP 200, got HTTP $code"
  echo "$ct" | grep -iEq "$expected_ct_regex" && pass "Content-Type: $ct" || fail "Unexpected Content-Type: '$ct'"

  if grep -iEq "<!DOCTYPE html|<html" "$TMP_BODY"; then
    fail "Body appears to be HTML (SPA fallback intercepted static file)"
  else
    pass "Non-HTML payload confirmed"
  fi

  if grep -Eq "$required_pattern" "$TMP_BODY"; then
    pass "Expected signature matched ($required_pattern)"
  else
    fail "Missing expected content matching: $required_pattern"
  fi

  # Edge-override check specifically for robots.txt
  if [[ "$path" == "/robots.txt" ]]; then
    if grep -iEq "^Disallow:[[:space:]]*/[[:space:]]*$" "$TMP_BODY"; then
      fail "Detected root 'Disallow: /' (likely Cloudflare AI Scrapers edge override)"
    else
      pass "No conflicting root 'Disallow: /' edge override detected"
    fi
  fi
}

check_route() {
  local path="$1"
  local url="${BASE_URL}${path}"

  printf "\n=== Clean Route: %s ===\n" "$url"
  local code
  code=$(fetch "$url")
  local ct
  ct=$(get_content_type)

  [[ "$code" == "200" ]] && pass "HTTP $code" || fail "Expected HTTP 200, got HTTP $code"
  echo "$ct" | grep -iEq "text/html" && pass "Content-Type: $ct" || fail "Unexpected Content-Type: '$ct'"

  if grep -iEq "<title>[^<]*SpaceEggz" "$TMP_BODY"; then
    pass "Updated <title> present"
  else
    fail "Missing or stale <title> tag"
  fi

  if [[ "$path" != "/" ]]; then
    if grep -Fq "rel=\"canonical\" href=\"https://spaceeggz.com${path}\"" "$TMP_BODY"; then
      pass "Per-route canonical present"
    else
      fail "Missing per-route canonical for $path"
    fi
  fi

  if grep -iEq '<meta[^>]+name=["'\'']description["'\''][^>]+content=["'\''][^"'\'']+' "$TMP_BODY"; then
    pass "Static meta description present"
  else
    fail "Missing static <meta name=\"description\"> tag"
  fi
}

# 1. Audit static crawler manifests
check_manifest "/robots.txt"  "text/plain"                "Sitemap:[[:space:]]*https://spaceeggz\.com/sitemap\.xml"
check_manifest "/llms.txt"    "text/(plain|markdown)"     "^# SpaceEggz"
check_manifest "/sitemap.xml" "(application|text)/xml"    "<urlset"

# 2. Audit canonical History API routes, including the new track and beginner room routes
for route in "/" "/start-here" "/foundations" "/capstone" "/operator/reference" "/learning-path" "/beginner" "/beginner/01" "/beginner/02" "/beginner/03" "/intermediate" "/mastery" "/field-manual" "/privacy" "/terms" "/contact" "/about" "/faq" "/glossary" "/placement" "/room/00" "/room/00/pow" "/room/01" "/room/01/pow" "/room/02" "/room/02/pow" "/room/03" "/room/03/pow" "/room/04" "/room/04/pow" "/room/05" "/room/05/pow" "/room/06" "/room/06/pow" "/room/07" "/room/07/pow" "/room/08" "/room/08/pow" "/room/09" "/room/09/pow"; do
  check_route "$route"
done

printf "\n=== Soft-404 probe ===\n"
code=$(fetch "${BASE_URL}/nonexistent-route-404-check")
[[ "$code" == "404" ]] && pass "Unknown route returned HTTP 404" || fail "Expected HTTP 404 for unknown route, got HTTP $code"
grep -qi "Page not found" "$TMP_BODY" && pass "Dedicated not-found view present" || fail "Unknown route did not render the not-found view"

printf "\n----------------------------------------\n"
if [[ "$FAILURES" -eq 0 ]]; then
  printf "AUDIT PASSED: All endpoints, headers, and metadata verified.\n"
  exit 0
else
  printf "AUDIT FAILED: %d check(s) did not pass.\n" "$FAILURES"
  exit 1
fi
