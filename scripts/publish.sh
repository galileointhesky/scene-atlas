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
before=$pages
git_dir=$(git rev-parse --absolute-git-dir)
domain=$(cat dist/CNAME)
if git cat-file -e "$pages:CNAME" 2>/dev/null && [[ "$(git show "$pages:CNAME")" != "$domain" ]]; then
  echo 'The GitHub Pages custom domain changed. Check the site URL before publishing.' >&2
  exit 1
fi
# Only the online export goes to Pages. The downloadable offline HTML stays on main.
if git cat-file -e "$pages:README.md" 2>/dev/null; then
  git show "$pages:README.md" > dist/README.md
fi
git read-tree --empty
(cd dist && git --git-dir="$git_dir" --work-tree="$PWD" add -fA -- .)
tree=$(git write-tree)
unset GIT_INDEX_FILE
if [[ "$tree" != "$(git rev-parse "$pages^{tree}")" ]]; then
  pages=$(git commit-tree "$tree" -p "$pages" -m "Deploy SceneAtlas from $(git rev-parse --short HEAD)")
fi
# A concurrent edit must fail the entire publish rather than overwrite either ref.
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push --atomic origin HEAD:refs/heads/main "$pages:refs/heads/gh-pages"
# Legacy Pages normally starts a build on a branch update. Avoid starting a
# second build for the same commit, which can cancel the first deployment.
endpoint="repos/$GITHUB_REPOSITORY/pages/builds"
for check in {1..5}; do
  state=$(gh api "$endpoint/latest" --jq '[.commit, .status] | join(" ")')
  case "$state" in
    "$pages built"|"$pages building"|"$pages queued") break ;;
  esac
  if [[ "$check" == 5 ]]; then
    gh api --method POST "$endpoint" --silent
  else
    sleep 5
  fi
done
expected=$(sha256sum dist/index.html | cut -d' ' -f1)
for n in {1..30}; do
  if curl --max-time 25 -fsSL --compressed "https://$domain/?rev=$pages" -o "$work/site" &&
     [[ "$(sha256sum "$work/site" | cut -d' ' -f1)" == "$expected" ]]; then
    echo "Verified the live gallery at $pages"
    echo "before=$before" >> "$GITHUB_OUTPUT"
    echo "after=$pages" >> "$GITHUB_OUTPUT"
    exit 0
  fi
  sleep 8
done
echo 'Pages did not serve the expected build in time' >&2
exit 1
