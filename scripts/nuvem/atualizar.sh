#!/usr/bin/env bash
# Atualiza o Taverneiro na nuvem (rodado a cada 2 minutos pelo taverna-atualizar.timer).
# Só vai para o ar uma VERSÃO (tag vX.Y.Z, criada pelo npm run lancar) e só depois que os testes do GitHub
# (Actions) passaram nela: commits soltos no main não derrubam o bot. O supervisor percebe os arquivos novos em
# src/ e reinicia o bot sozinho, mas só depois que este script apaga dados/atualizando (fim do npm ci).
# Para mandar o main na hora (correção urgente): bash scripts/nuvem/atualizar.sh --main
set -euo pipefail
cd "$(dirname "$0")/../.."

git fetch --quiet --tags origin main

if [[ "${1:-}" == "--main" ]]; then
  alvo="$(git rev-parse origin/main)"
  rotulo="main"
else
  tag="$(git tag --list 'v*' --sort=-v:refname | head -1)"
  [[ -z "$tag" ]] && exit 0
  alvo="$(git rev-list -n1 "$tag")"
  rotulo="$tag"
  # Já está nela, ou mais à frente (ex.: alguém mandou o main à mão): nada a fazer.
  git merge-base --is-ancestor "$alvo" HEAD && exit 0
  # Testes do GitHub nesse commit: espera terminarem; se falharam, não atualiza.
  situacao="$(curl -fsS "https://api.github.com/repos/Gabs-X/taverna-bot/commits/$alvo/check-runs" | node -e '
    let d = ""; process.stdin.on("data", (c) => (d += c)).on("end", () => {
      const runs = JSON.parse(d).check_runs ?? [];
      if (!runs.length || runs.some((r) => r.status !== "completed")) return console.log("pendente");
      console.log(runs.every((r) => ["success", "skipped", "neutral"].includes(r.conclusion)) ? "ok" : "falhou");
    });' || echo pendente)"
  case "$situacao" in
    ok) ;;
    pendente) exit 0 ;;
    *) echo "A versão $tag está com os testes do GitHub falhando: não atualizei."; exit 0 ;;
  esac
fi

[[ "$(git rev-parse HEAD)" == "$alvo" ]] && exit 0
antes="$(git rev-parse HEAD)"
# Avisa o supervisor para não religar o bot no meio da troca (o npm ci apaga o node_modules antes de reinstalar).
mkdir -p dados
touch dados/atualizando
# Renova a marca a cada minuto: num npm ci demorado o supervisor não a toma por resto de atualização morta.
( while sleep 60; do touch dados/atualizando; done ) &
renovar=$!
trap 'kill $renovar 2>/dev/null; rm -f dados/atualizando' EXIT
git merge --ff-only --quiet "$alvo"
# Dependências mudaram: instala antes de o supervisor reiniciar o bot.
# Só o número da versão mudou (todo lançamento muda): não precisa reinstalar nada.
deps() { git show "$1:package-lock.json" | node -e 'let d=""; process.stdin.on("data", (c) => (d += c)).on("end", () => { const j = JSON.parse(d); delete j.version; if (j.packages?.[""]) delete j.packages[""].version; process.stdout.write(JSON.stringify(j)); });'; }
if [[ "$(deps "$antes")" != "$(deps HEAD)" ]]; then npm ci --silent; fi
echo "Atualizado para $rotulo: $(git log -1 --format='%h %s')"
