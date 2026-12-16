#!/usr/bin/env bash
# Publie les changements en cours du dépôt sur main (le site GitHub Pages se met à jour tout seul).
#
# Usage :  tools/publier.sh "Titre du changement" [page] [patch|minor|major|aucune]
#   page    : la page modifiée, ex. jeux/sable-de-minuit.html (facultatif)
#             Si elle contient  const VERSION = 'x.y.z'  (ou  VERSION = 'x.y.z'), le numéro monte
#             (patch par défaut) et les  ?v=x.y.z  de ses scripts suivent, pour que les téléphones
#             ne gardent pas l'ancien code en cache. Après le déploiement, le script vérifie la version en ligne.
#   niveau  : patch (corrections, petits réglages), minor (nouveauté), major (gros changement), aucune
#
# Ce que fait le script, dans l'ordre :
#   1. monte la version de la page (si elle en a une) ;
#   2. lance les tests rapides  */tests/*.test.js  (arrêt si un test échoue) ; pas les sous-dossiers (tests physiques, à la main) ;
#   3. crée une branche, commit, se replace sur le main à jour (une autre session a pu publier entre-temps),
#      pousse, ouvre une pull request et la fusionne (squash) ;
#   4. remet la copie locale sur main, attend le déploiement GitHub Pages et vérifie la page en ligne.
#
# Variables facultatives :
#   PUBLIER_PIED  : lignes ajoutées à la fin du message de commit et de la pull request (ex. attribution)
#   PUBLIER_CORPS : description de la pull request (par défaut : le titre)
# Il faut  git  et  gh  (connecté au compte qui a les droits sur le dépôt).
set -euo pipefail

TITRE="${1:?Usage : tools/publier.sh \"Titre\" [page] [patch|minor|major|aucune]}"
PAGE="${2:-}"
NIVEAU="${3:-patch}"
SITE="https://croquy.github.io/My-Tools"
cd "$(git rev-parse --show-toplevel)"
REPO="$(git remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')"  # ex. Croquy/my-tools

if [ -z "$(git status --porcelain)" ]; then echo "Rien à publier."; exit 1; fi
git fetch -q origin main

# 1. Version de la page
VERSION=""
if [ -n "$PAGE" ] && [ "$NIVEAU" != "aucune" ] && grep -qE "VERSION = '[0-9]+\.[0-9]+\.[0-9]+'" "$PAGE"; then
  ANCIENNE="$(grep -oE "VERSION = '[0-9]+\.[0-9]+\.[0-9]+'" "$PAGE" | head -1 | grep -oE "[0-9]+\.[0-9]+\.[0-9]+")"
  IFS=. read -r MA MI PA <<<"$ANCIENNE"
  case "$NIVEAU" in
    major) MA=$((MA+1)); MI=0; PA=0 ;;
    minor) MI=$((MI+1)); PA=0 ;;
    *)     PA=$((PA+1)) ;;
  esac
  VERSION="$MA.$MI.$PA"
  sed -i "s/VERSION = '$ANCIENNE'/VERSION = '$VERSION'/; s/?v=$ANCIENNE\"/?v=$VERSION\"/g" "$PAGE"
  echo "Version : $ANCIENNE → $VERSION"
fi

# 2. Tests
for t in $(ls -d */tests 2>/dev/null); do
  if ls "$t"/*.test.js >/dev/null 2>&1; then echo "Tests : $t"; node --test "$t"/*.test.js >/dev/null || { echo "Des tests échouent : rien n'est publié (node --test $t/*.test.js pour voir)."; exit 1; }; fi
done

# 3. Branche, commit, pull request, fusion
TITRE_V="$TITRE"; [ -n "$VERSION" ] && TITRE_V="$TITRE ($VERSION)"
BRANCHE="claude/publier-$(date +%s)$RANDOM"
git checkout -q -b "$BRANCHE"
git add -A
MSG="$TITRE_V"; [ -n "${PUBLIER_PIED:-}" ] && MSG="$MSG

$PUBLIER_PIED"
git commit -q -m "$MSG"
if ! git rebase -q origin/main; then
  echo "Conflit avec main (une autre session a modifié les mêmes lignes). Résoudre, puis  git rebase --continue  et relancer la fin à la main."
  exit 1
fi
git push -q -u origin "$BRANCHE"
CORPS="${PUBLIER_CORPS:-$TITRE_V}"; [ -n "${PUBLIER_PIED:-}" ] && CORPS="$CORPS

$PUBLIER_PIED"
N="$(gh api "repos/$REPO/pulls" -f title="$TITRE_V" -f head="$BRANCHE" -f base=main -f body="$CORPS" --jq .number)"
for essai in 1 2 3 4; do
  sleep 5
  if gh api -X PUT "repos/$REPO/pulls/$N/merge" -f merge_method=squash --jq .message 2>/dev/null; then break; fi
  [ "$essai" = 4 ] && { echo "La fusion de la PR #$N a échoué : voir sur GitHub."; exit 1; }
done

# 4. Copie locale et déploiement
git fetch -q origin main
git checkout -q -B main origin/main
git branch -D "$BRANCHE" -q
git push -q origin --delete "$BRANCHE" 2>/dev/null || true
SHA="$(git rev-parse HEAD)"
echo "Fusionné (PR #$N). Attente du déploiement…"
for i in $(seq 1 60); do
  ETAT="$(gh api "repos/$REPO/actions/runs?head_sha=$SHA" --jq '.workflow_runs[0] | (.status // "") + " " + (.conclusion // "")' 2>/dev/null || true)"
  case "$ETAT" in completed*) break ;; esac
  sleep 10
done
echo "Déploiement : ${ETAT:-inconnu}"
if [ -n "$PAGE" ]; then
  sleep 10
  if [ -n "$VERSION" ]; then
    EN_LIGNE="$(curl -s "$SITE/$PAGE" | grep -oE "VERSION = '[0-9.]+'" | head -1)"
    echo "En ligne : ${EN_LIGNE:-version introuvable} (attendue : $VERSION)"
  else
    echo "Page : $SITE/$PAGE ($(curl -s -o /dev/null -w '%{http_code}' "$SITE/$PAGE"))"
  fi
fi
