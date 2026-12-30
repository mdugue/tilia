#!/usr/bin/env bash
# Starts the Mac jobs of a run again that GitHub had no machine for
# (docs/RELEASING.md, "When no Mac is free"). GitHub cancels a job that no
# runner took within about 15 minutes and does not try again.
#
#   scripts/rerun-lost-macs.sh <run id>          reruns until a Mac came
#   DRY_RUN=1 scripts/rerun-lost-macs.sh <run id> only says what it would do
#
# Needs gh, with a token that may write "actions" in GITHUB_REPOSITORY.
set -euo pipefail

run="${1:?the id of a workflow run}"
repository="${GITHUB_REPOSITORY:-mdugue/tilia}"
# Each attempt waits 15 minutes for a Mac; eight fill about two hours.
max_attempts=8
poll_seconds=60

# "lost" if the run failed for want of a runner alone, else why not. A run
# someone cancelled ends as "cancelled", not as "failure", and stays so; a
# job that ran and failed is a finding and must not be tried away.
verdict() {
  local conclusion
  conclusion="$(gh api "repos/${repository}/actions/runs/${run}" --jq '.conclusion // "running"')"
  if [ "${conclusion}" != "failure" ]; then
    echo "${conclusion}"
    return
  fi
  gh api "repos/${repository}/actions/runs/${run}/jobs?filter=latest&per_page=100" --jq '
    [.jobs[] | select(.conclusion != "success" and .conclusion != "skipped")]
    | if length > 0 and all(.[]; .conclusion == "cancelled" and ((.runner_id // 0) == 0))
      then "lost" else "really failed" end'
}

while true; do
  state="$(verdict)"
  attempt="$(gh api "repos/${repository}/actions/runs/${run}" --jq .run_attempt)"
  echo "Run ${run}, attempt ${attempt}: ${state}"
  if [ "${state}" != "lost" ]; then
    exit 0
  fi
  if [ "${attempt}" -ge "${max_attempts}" ]; then
    echo "::error::No Mac in ${attempt} attempts. Start the run again later with \"Re-run failed jobs\"."
    exit 1
  fi
  if [ -n "${DRY_RUN:-}" ]; then
    echo "Would start the lost jobs again"
    exit 0
  fi
  gh api -X POST "repos/${repository}/actions/runs/${run}/rerun-failed-jobs" > /dev/null
  # The next attempt is over once its number has gone up and it has ended.
  until [ "$(gh api "repos/${repository}/actions/runs/${run}" \
    --jq "(.run_attempt > ${attempt}) and .status == \"completed\"" || echo unknown)" = "true" ]; do
    sleep "${poll_seconds}"
  done
done
