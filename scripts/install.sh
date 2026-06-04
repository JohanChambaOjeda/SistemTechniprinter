#!/usr/bin/env bash
#
# install.sh — Instalador y configurador del entorno de desarrollo de Techniprinter.
#
# Uso:
#   ./scripts/install.sh [--tool <nombre>] [opciones]
#
# --tool <nombre> selecciona qué componente instalar/configurar:
#   all          Backend + Frontend + archivos .env (valor por defecto)
#   backend      Instala dependencias del backend y crea su .env
#   frontend     Instala dependencias del frontend y crea su .env.local
#   database     Carga database/schema.sql en MySQL (requiere credenciales)
#   claude-code  Configura el entorno para Claude Code en la web (hook
#                SessionStart) y ejecuta la instalación completa
#
# Opciones:
#   --skip-env   No copiar los archivos .env de ejemplo
#   -h, --help   Mostrar esta ayuda
#
set -euo pipefail

# --- Rutas -------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

# --- Colores -----------------------------------------------------------------
if [[ -t 1 ]]; then
  C_RESET="\033[0m"; C_BLUE="\033[34m"; C_GREEN="\033[32m"
  C_YELLOW="\033[33m"; C_RED="\033[31m"; C_BOLD="\033[1m"
else
  C_RESET=""; C_BLUE=""; C_GREEN=""; C_YELLOW=""; C_RED=""; C_BOLD=""
fi

info()  { printf "${C_BLUE}==>${C_RESET} %s\n" "$*"; }
ok()    { printf "${C_GREEN}✓${C_RESET} %s\n" "$*"; }
warn()  { printf "${C_YELLOW}!${C_RESET} %s\n" "$*"; }
err()   { printf "${C_RED}✗ %s${C_RESET}\n" "$*" >&2; }

# --- Ayuda -------------------------------------------------------------------
usage() {
  sed -n '3,18p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

# --- Comprobaciones ----------------------------------------------------------
require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    err "No se encontró '$1'. Instálalo antes de continuar."
    exit 1
  fi
}

check_node() {
  require_cmd node
  require_cmd npm
  local major
  major="$(node -p 'process.versions.node.split(".")[0]')"
  if (( major < 18 )); then
    warn "Node.js $(node -v) detectado. Se recomienda Node 18 o superior."
  else
    ok "Node.js $(node -v) / npm $(npm -v)"
  fi
}

# --- Archivos .env -----------------------------------------------------------
copy_env() {
  # copy_env <archivo_ejemplo> <archivo_destino>
  local example="$1" target="$2"
  if [[ ! -f "${example}" ]]; then
    warn "No existe ${example#${ROOT_DIR}/}; se omite."
    return
  fi
  if [[ -f "${target}" ]]; then
    ok "${target#${ROOT_DIR}/} ya existe; no se sobrescribe."
  else
    cp "${example}" "${target}"
    ok "Creado ${target#${ROOT_DIR}/} (recuerda completar sus valores)."
  fi
}

# --- Instaladores por componente --------------------------------------------
install_backend() {
  info "Instalando dependencias del backend…"
  ( cd "${ROOT_DIR}/backend" && npm install )
  [[ "${SKIP_ENV}" == true ]] || copy_env "${ROOT_DIR}/backend/.env.example" "${ROOT_DIR}/backend/.env"
  ok "Backend listo."
}

install_frontend() {
  info "Instalando dependencias del frontend…"
  ( cd "${ROOT_DIR}/frontend" && npm install )
  [[ "${SKIP_ENV}" == true ]] || copy_env "${ROOT_DIR}/frontend/.env.local.example" "${ROOT_DIR}/frontend/.env.local"
  ok "Frontend listo."
}

install_database() {
  local schema="${ROOT_DIR}/database/schema.sql"
  if [[ ! -f "${schema}" ]]; then
    err "No se encontró ${schema#${ROOT_DIR}/}."
    exit 1
  fi
  require_cmd mysql

  # Carga variables del .env del backend si existe.
  local env_file="${ROOT_DIR}/backend/.env"
  if [[ -f "${env_file}" ]]; then
    # shellcheck disable=SC1090
    set -a; source "${env_file}"; set +a
  fi
  local host="${DB_HOST:-localhost}" port="${DB_PORT:-3306}"
  local user="${DB_USER:-root}" db="${DB_NAME:-techniprinter}"

  info "Cargando esquema en MySQL (${user}@${host}:${port}/${db})…"
  if [[ -n "${DB_PASSWORD:-}" ]]; then
    mysql -h "${host}" -P "${port}" -u "${user}" -p"${DB_PASSWORD}" < "${schema}"
  else
    mysql -h "${host}" -P "${port}" -u "${user}" -p < "${schema}"
  fi
  ok "Base de datos cargada."
}

configure_claude_code() {
  info "Configurando entorno de Claude Code…"
  local claude_dir="${ROOT_DIR}/.claude"
  local settings="${claude_dir}/settings.json"
  mkdir -p "${claude_dir}"

  if [[ -f "${settings}" ]]; then
    ok ".claude/settings.json ya existe; no se modifica."
  else
    cat > "${settings}" <<'JSON'
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "bash scripts/install.sh --tool all --skip-env"
          }
        ]
      }
    ]
  }
}
JSON
    ok "Creado .claude/settings.json con hook SessionStart."
  fi

  # Tras configurar el hook, deja el entorno listo.
  install_backend
  install_frontend
  ok "Entorno de Claude Code configurado."
}

# --- Parseo de argumentos ----------------------------------------------------
TOOL="all"
SKIP_ENV=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tool)
      [[ $# -ge 2 ]] || { err "--tool requiere un valor."; exit 1; }
      TOOL="$2"; shift 2 ;;
    --tool=*)
      TOOL="${1#*=}"; shift ;;
    --skip-env)
      SKIP_ENV=true; shift ;;
    -h|--help)
      usage; exit 0 ;;
    *)
      err "Argumento desconocido: $1"; echo; usage; exit 1 ;;
  esac
done

# --- Ejecución ---------------------------------------------------------------
printf "${C_BOLD}Techniprinter — instalación (tool: %s)${C_RESET}\n" "${TOOL}"
check_node

case "${TOOL}" in
  all)
    install_backend
    install_frontend
    ;;
  backend)     install_backend ;;
  frontend)    install_frontend ;;
  database)    install_database ;;
  claude-code) configure_claude_code ;;
  *)
    err "Valor de --tool no válido: '${TOOL}'."
    echo "Valores admitidos: all, backend, frontend, database, claude-code"
    exit 1 ;;
esac

printf "\n${C_GREEN}${C_BOLD}Instalación completada.${C_RESET}\n"
