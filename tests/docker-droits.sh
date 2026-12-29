#!/bin/sh
# Le conteneur doit pouvoir écrire dans un dossier de données, quel que soit son propriétaire.
# Usage : sh tests/docker-droits.sh   (après « docker compose build »)
set -eu
export MSYS_NO_PATHCONV=1
image=pharmacie-maison
volume=pharmacie-droits
trap 'docker volume rm -f "$volume" >/dev/null' EXIT

# Proprietaire du dossier → utilisateur attendu dans le conteneur.
for cas in 0:1000 1234:1234 1000:1000; do
  proprietaire=${cas%:*}
  attendu=${cas#*:}
  docker volume rm -f "$volume" >/dev/null
  # Le fichier témoin empêche Docker de réinitialiser les droits d'un volume vide.
  docker run --rm -u root --entrypoint sh -v "$volume:/app/data" "$image" \
    -c "touch data/temoin && chown -R $proprietaire:$proprietaire data"
  obtenu=$(docker run --rm -v "$volume:/app/data" "$image" \
    sh -c 'mkdir -p data/raw && touch data/raw/essai data/temoin && npm --version >/dev/null && id -u')
  [ "$obtenu" = "$attendu" ] || { echo "ECHEC propriétaire $proprietaire : utilisateur $obtenu au lieu de $attendu"; exit 1; }
  echo "OK propriétaire $proprietaire → utilisateur $obtenu"
done
