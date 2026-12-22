#!/usr/bin/env bash
# Fail fast when the site under test cannot be reached from this machine.
#
# Without this check a runner whose connections to the site are dropped keeps
# waiting: Cypress gives up after about 10 minutes, Playwright runs into the
# timeout of every page. Any HTTP answer counts as reachable, also an error
# page: judging the content is up to the tests.
#
# Usage: scripts/check-site-reachable.sh <url>
set -uo pipefail

url="${1:?usage: check-site-reachable.sh <url>}"
attempts=3

# The address helps the site's administrators to find dropped connections in their logs. It is logged
# for successful checks too, to compare the addresses that connect with those that do not.
ip=$(curl --silent --max-time 10 https://checkip.amazonaws.com || true)
echo "Runner IP address: ${ip:-unknown}"

for ((i = 1; i <= attempts; i++)); do
  if result=$(curl --silent --show-error --output /dev/null --connect-timeout 10 --max-time 20 \
    --write-out 'HTTP %{http_code} in %{time_total} s' "$url" 2>&1); then
    echo "$url is reachable: $result"
    exit 0
  fi
  echo "Attempt $i of $attempts failed: $result"
  if ((i < attempts)); then sleep 5; fi
done

message="$url could not be reached from this runner (IP address ${ip:-unknown}, $(date -u +'%Y-%m-%d %H:%M UTC')). No test was run."
echo "::error title=Site not reachable::$message"
if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "problem=$message" >> "$GITHUB_OUTPUT"; fi
exit 1
