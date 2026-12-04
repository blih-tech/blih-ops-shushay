#!/usr/bin/env bash
set -Eeuo pipefail

KEEP_RELEASES="${KEEP_RELEASES:-3}"
if ! [[ "$KEEP_RELEASES" =~ ^[1-9][0-9]*$ ]]; then
  echo "KEEP_RELEASES must be a positive integer." >&2
  exit 1
fi

for repository in blih-platform-api blih-platform-web; do
  mapfile -t images < <(
    docker image ls "$repository" --format '{{.CreatedAt}}|{{.ID}}|{{.Tag}}' \
      | sort -r | awk -F'|' '!seen[$2]++ { print $2 "|" $3 }'
  )
  (( ${#images[@]} > KEEP_RELEASES )) || continue
  for entry in "${images[@]:KEEP_RELEASES}"; do
    image_id="${entry%%|*}"
    tag="${entry#*|}"
    if [[ -n "$(docker ps -aq --filter "ancestor=$image_id")" ]]; then
      echo "Keeping in-use image $repository:$tag ($image_id)"
      continue
    fi
    if [[ "$tag" == "<none>" ]]; then
      docker image rm "$image_id"
    else
      docker image rm "$repository:$tag"
    fi
  done
done

docker builder prune --filter 'until=168h' --force
