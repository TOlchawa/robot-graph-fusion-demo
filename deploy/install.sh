#!/usr/bin/env bash
set -euo pipefail

JAR_PATH="${1:?Podaj ścieżkę do robot-graph-fusion-demo-1.0.0.jar}"
APP_DIR=/opt/robot-graph-fusion
SERVICE=robot-graph-fusion.service

if [[ $EUID -ne 0 ]]; then
  echo "Uruchom jako root." >&2
  exit 1
fi
if [[ ! -s "$JAR_PATH" ]]; then
  echo "Nie znaleziono niepustego pliku JAR: $JAR_PATH" >&2
  exit 1
fi

if ! id robotfusion >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_DIR" --shell /usr/sbin/nologin robotfusion
fi
install -d -o robotfusion -g robotfusion "$APP_DIR"
install -m 0644 "$JAR_PATH" "$APP_DIR/app.jar.next"
install -m 0644 "$(dirname "$0")/robot-graph-fusion.service" "/etc/systemd/system/$SERVICE"

if [[ -f "$APP_DIR/app.jar" ]]; then
  cp -a "$APP_DIR/app.jar" "$APP_DIR/app.jar.previous"
fi
mv "$APP_DIR/app.jar.next" "$APP_DIR/app.jar"
chown robotfusion:robotfusion "$APP_DIR/app.jar"

systemctl daemon-reload
systemctl enable "$SERVICE" >/dev/null
systemctl restart "$SERVICE"

healthy=false
for _ in $(seq 1 30); do
  if curl --fail --silent --max-time 2 http://127.0.0.1:8085/robot-graph-fusion/api/state >/dev/null; then
    healthy=true
    break
  fi
  sleep 1
done

if [[ "$healthy" != true ]]; then
  echo "Usługa nie przeszła kontroli HTTP." >&2
  if [[ -f "$APP_DIR/app.jar.previous" ]]; then
    cp -a "$APP_DIR/app.jar.previous" "$APP_DIR/app.jar"
    systemctl restart "$SERVICE"
    echo "Przywrócono poprzedni JAR tej aplikacji." >&2
  fi
  systemctl status "$SERVICE" --no-pager >&2 || true
  exit 1
fi

echo "Robot Graph Fusion działa na 127.0.0.1:8085/robot-graph-fusion/."
echo "Nginx nie został zmieniony; dołącz deploy/nginx-location.conf do właściwego bloku server."
