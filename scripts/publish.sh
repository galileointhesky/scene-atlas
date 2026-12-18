#!/usr/bin/env bash
set -euo pipefail

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add -- README.md data/scenes.json assets/readme public/images index.html
if ! git diff --cached --quiet; then
  git commit -m "Publish reviewed SceneAtlas catalog"
fi
# Keep the source and workflow out of the public Pages artifact.
git fetch origin gh-pages:refs/remotes/origin/gh-pages
pages=$(git rev-parse origin/gh-pages)
work=$(mktemp -d)
export GIT_INDEX_FILE="$work/index"
git read-tree "$pages"
git add -- index.html .nojekyll
tree=$(git write-tree)
unset GIT_INDEX_FILE
if [[ "$tree" != "$(git rev-parse "$pages^{tree}")" ]]; then
  pages=$(git commit-tree "$tree" -p "$pages" -m "Deploy SceneAtlas from $(git rev-parse --short HEAD)")
fi
# A concurrent edit must fail the entire publish rather than overwrite either ref.
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push --atomic origin HEAD:refs/heads/main "$pages:refs/heads/gh-pages"
# A GITHUB_TOKEN push alone does not reliably trigger a Pages rebuild.
gh api --method POST "repos/$GITHUB_REPOSITORY/pages/builds" --silent
expected=$(sha256sum index.html | cut -d' ' -f1)
for n in {1..30}; do
  if curl --max-time 25 -fsSL --compressed "https://galileointhesky.github.io/scene-atlas/?rev=$pages" -o "$work/site" &&
     [[ "$(sha256sum "$work/site" | cut -d' ' -f1)" == "$expected" ]]; then
    echo "Verified the live gallery at $pages"
    exit 0
  fi
  sleep 8
done
echo 'Pages did not serve the expected build in time' >&2
exit 1
