#!/usr/bin/env python3
"""Report what this deploy shipped to the backend, which posts it to the team's
Telegram channel in Uzbek (pimpo-backend src/deploy-notice: Gemini translates,
the platform bot sends).

Only commits whose message carries the tag "[" + "tg" + "]" are reported.

Runs in deploy-notes.yml on every push to main (the same script as the
dashboard's, pimpo-nextjs). Collects every commit since the head of this
workflow's last successful run - not event.before, because a cancelled or
failed run would leave its commits unreported - and POSTs them to
$API_URL/platform/deploy-notice. A failed send never fails the job; a
missing token does, so the commits wait for it instead of being skipped.

The storefront itself is built and deployed by Coolify, which this workflow
does not wait for: the note can arrive a few minutes before the change is live.

Env:
  API_URL, DEPLOY_NOTICE_TOKEN                  unset = the job fails, nothing is posted
  GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_SHA   set by Actions
  BASE_WORKFLOW   workflow file whose last successful run is the base
  BASE_OVERRIDE   a sha to start after instead (a manual run: re-announce)
  FIRST_BASE      a sha to start after when this workflow has never succeeded
  DEPLOY_LABEL    name shown in the header (default: the repo name)
  DRY_RUN=1       print the payload instead of sending it
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request

MAX_COMMITS = 40
# The tag a commit message carries to be posted (owner, 2026-11-24).
TG_FLAG = re.compile(r"\[tg\]", re.IGNORECASE)


def github(path):
    base = os.environ.get("GITHUB_API_URL", "https://api.github.com")
    req = urllib.request.Request(
        base + path,
        headers={
            "Authorization": "Bearer " + os.environ["GITHUB_TOKEN"],
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        return json.load(res)


def base_sha(repo):
    override = os.environ.get("BASE_OVERRIDE", "").strip()
    if override:
        return override
    runs = github(
        f"/repos/{repo}/actions/workflows/{os.environ['BASE_WORKFLOW']}/runs"
        "?branch=main&status=success&per_page=1"
    )["workflow_runs"]
    if runs:
        return runs[0]["head_sha"]
    return os.environ.get("FIRST_BASE", "").strip() or None


def shipped(repo, base, head):
    """(commits oldest first, total count) between base and head."""
    if base == head:
        return [], 0  # a re-run of what is already live
    if base:
        try:
            data = github(f"/repos/{repo}/compare/{base}...{head}")
            return data["commits"][-MAX_COMMITS:], data["total_commits"]
        except urllib.error.HTTPError as err:
            # A force push can leave base unreachable; report at least the head.
            print(f"compare {base[:7]}...{head[:7]} failed ({err.code}); head commit only")
    return [github(f"/repos/{repo}/commits/{head}")], 1


def main():
    api_url = os.environ.get("API_URL", "").strip().rstrip("/")
    token = os.environ.get("DEPLOY_NOTICE_TOKEN", "").strip()
    dry = os.environ.get("DRY_RUN") == "1"
    if not dry and not (api_url and token):
        # Unlike the dashboard's copy, this one fails: a quiet skip would count
        # as a successful run, the base would move on, and the commits waiting
        # for the secret would never be announced. Add the secret, re-run.
        sys.exit(
            "DEPLOY_NOTICE_TOKEN is not set: add it under Settings > Secrets and "
            "variables > Actions, then re-run this job. Nothing was posted."
        )

    repo = os.environ["GITHUB_REPOSITORY"]
    head = os.environ["GITHUB_SHA"]
    web = f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{repo}"

    base = base_sha(repo)
    commits, total = shipped(repo, base, head)
    commits = [c for c in commits if len(c.get("parents", [])) < 2]  # skip merges
    if not commits:
        print("Nothing new since the last deploy - skipping.")
        return
    # Only commits tagged for Telegram are reported; the backend applies the
    # same rule and strips the tag, this just saves a call when there are none.
    commits = [c for c in commits if TG_FLAG.search(c["commit"]["message"])]
    if not commits:
        print("No commit tagged for Telegram - skipping.")
        return

    payload = {
        "label": os.environ.get("DEPLOY_LABEL") or repo.split("/")[-1],
        "commits": [
            {"sha": c["sha"], "message": c["commit"]["message"], "url": f"{web}/commit/{c['sha']}"}
            for c in commits
        ],
        "total": total,
    }
    if base and base != head:
        payload["compareUrl"] = f"{web}/compare/{base[:12]}...{head[:12]}"

    if dry:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return
    req = urllib.request.Request(
        f"{api_url}/platform/deploy-notice",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "X-Deploy-Token": token},
    )
    try:
        # The backend translates before it answers; give Gemini time.
        urllib.request.urlopen(req, timeout=150).read()
    except urllib.error.HTTPError as err:
        print(f"backend {err.code}: {err.read().decode(errors='replace')}")
        raise
    print(f"Reported {len(commits)} commit(s).")


if __name__ == "__main__":
    try:
        main()
    except Exception as err:  # noqa: BLE001 - a notice must never fail a deploy
        print(f"deploy notice not sent: {err!r}")
