#!/usr/bin/env bash
set -euo pipefail

version=$(node -p 'require("./package.json").version')

if [ "$GITHUB_REF_NAME" != "$version" ]; then
  echo "::error::Tag $GITHUB_REF_NAME differs from package.json version $version"
  exit 1
fi

if ! git merge-base --is-ancestor "$GITHUB_SHA" origin/main; then
  echo "::error::Tagged commit $GITHUB_SHA is not on main"
  exit 1
fi
