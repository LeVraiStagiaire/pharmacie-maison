#!/bin/sh
# Le dossier de données peut appartenir à n'importe qui (volume Docker, dossier de l'hôte, NAS) :
# on travaille sous son propriétaire, et jamais sous root.
set -e
if [ "$(id -u)" = 0 ]; then
  uid=$(stat -c %u /app/data)
  gid=$(stat -c %g /app/data)
  if [ "$uid" = 0 ]; then uid=1000; gid=1000; fi
  # Reprend aussi les fichiers laissés par un autre utilisateur. Sans effet sur un dossier Windows.
  find /app/data ! -user "$uid" -exec chown "$uid:$gid" {} + 2>/dev/null || true
  chown -R "$uid:$gid" /app/.next/cache
  exec su-exec "$uid:$gid" env HOME=/tmp "$@"
fi
exec "$@"
