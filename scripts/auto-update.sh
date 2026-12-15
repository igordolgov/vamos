#!/usr/bin/env bash
# ============================================================
# scripts/auto-update.sh — самообновление приложения на сервере.
#
# Что делает:
#   1. git fetch + сравнение HEAD с origin/main;
#      если различий нет — выход (запуск по таймеру безопасен);
#   2. git pull --ff-only → bun install --frozen-lockfile → bun run build;
#   3. перезапуск сервера:
#      — канонически: systemd-юнит (deploy/vamos.service, есть
#        Restart=always — поднимет сервер и после падения);
#      — без юнита: остановка процесса node по рабочему каталогу
#        ЭТОГО приложения и запуск заново через nohup;
#   4. ожидание /api/health — сценарий падает, если сервер не ожил.
#
# Запуск вручную (тот же путь, что и у таймера):
#   bun run update
#   bash scripts/auto-update.sh
#
# Расписание (один раз настроить — см. README «Автообновление»):
#   systemd: deploy/vamos-update.timer  (ежедневно ~05:00)
#   cron:    0 5 * * *  bash /путь/к/vamos/scripts/auto-update.sh
#
# Переменные окружения (необязательные):
#   UPDATE_BRANCH  ветка обновления        (по умолчанию main)
#   UPDATE_SERVICE имя systemd-юнита       (vamos; пусто — без systemd)
#   UPDATE_PORT    порт для /api/health    (3000)
#
# Если на том же сервере живёт и «Davai» — у каждого приложения
# свои UPDATE_PORT и имя юнита (переменные или правка файла).
#
# Логи: logs/auto-update.log (и stdout — journalctl -u vamos-update)
# ============================================================
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

BRANCH="${UPDATE_BRANCH:-main}"
SERVICE="${UPDATE_SERVICE:-vamos}"
PORT="${UPDATE_PORT:-3000}"
LOG_DIR="$APP_DIR/logs"
mkdir -p "$LOG_DIR"
LOG="$LOG_DIR/auto-update.log"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG"; }

# --- 1. Есть ли что обновлять ----------------------------------------------
if ! git fetch origin "$BRANCH" --quiet 2>>"$LOG"; then
  log "ОШИБКА: git fetch не удался (нет сети? нет remote origin?)"
  exit 1
fi
LOCAL="$(git rev-parse --short HEAD)"
REMOTE="$(git rev-parse --short "origin/$BRANCH")"

if [ "$LOCAL" = "$REMOTE" ]; then
  log "Актуально: $LOCAL — обновлений нет"
  exit 0
fi
log "Есть обновление: $LOCAL → $REMOTE"

# --- 2. Загрузка, зависимости, сборка --------------------------------------
# Локальные коммиты поверх origin (горячие правки прямо на сервере)
# не дают fast-forward — их не затираем, обновление откладываем
if ! git pull --ff-only origin "$BRANCH" >>"$LOG" 2>&1; then
  log "ОШИБКА: git pull не прошёл (локальные коммиты/конфликт?) — нужен ручной разбор"
  exit 1
fi

if ! bun install --frozen-lockfile >>"$LOG" 2>&1; then
  log "ОШИБКА: bun install — сервер продолжил работать на старой версии"
  exit 1
fi

if ! bun run build >>"$LOG" 2>&1; then
  log "ОШИБКА: сборка упала — сервер продолжил работать на старой версии (см. лог выше)"
  exit 1
fi
log "Новая версия собрана ($REMOTE)"

# --- 3. Перезапуск ----------------------------------------------------------
restart_systemd() {
  [ -n "$SERVICE" ] || return 1
  if systemctl cat "$SERVICE.service" >/dev/null 2>&1; then
    systemctl restart "$SERVICE.service" && return 0
  fi
  if systemctl --user cat "$SERVICE.service" >/dev/null 2>&1; then
    systemctl --user restart "$SERVICE.service" && return 0
  fi
  return 1
}

# Запасной путь без systemd: по рабочему каталогу находим процессы
# node .output/server/index.mjs ИМЕННО этого приложения (соседние
# приложения на том же сервере не трогаем) и поднимаем заново
restart_fallback() {
  local pids pid
  pids=""
  for pid in $(pgrep -f '\.output/server/index\.mjs' || true); do
    if [ "$(readlink "/proc/$pid/cwd" 2>/dev/null)" = "$APP_DIR" ]; then
      pids="$pids $pid"
    fi
  done
  if [ -n "$pids" ]; then
    log "Останавливаю старый сервер (PID:$pids)"
    kill $pids 2>/dev/null || true
    sleep 2
    kill -9 $pids 2>/dev/null || true
  fi
  log "Запускаю сервер: порт $PORT, лог logs/server.log"
  ( PORT="$PORT" nohup node .output/server/index.mjs >>"$LOG_DIR/server.log" 2>&1 & )
}

if restart_systemd; then
  log "Перезапуск: systemd ($SERVICE)"
else
  restart_fallback
fi

# --- 4. Живость --------------------------------------------------------------
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then
    log "Сервер отвечает — версия $REMOTE в работе"
    exit 0
  fi
  sleep 1
done
log "ВНИМАНИЕ: /api/health не отвечает 30 с — смотрите logs/server.log (и journalctl -u $SERVICE, если systemd)"
exit 1
