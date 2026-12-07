# every check at every size, one after the other: bash todo.sh (from v3/). Builds the game first; exits 1 if any check failed.
cd "$(dirname "$0")" || exit 1
mkdir -p out
falhas=()
run() {
  echo "== $*"
  node "$@" > out/log.txt 2>&1; c=$?
  grep "FAIL\|PROB\|BAD\|ERROR\|Error" out/log.txt; g=$?
  echo "exit $c"
  if [ "$c" -ne 0 ] || [ "$g" -eq 0 ]; then falhas+=("$*"); cat out/log.txt | tail -20; fi
}
[ -n "$TODO_SO" ] && { run "$TODO_SO"; [ ${#falhas[@]} -eq 0 ]; exit $?; }
node build.mjs || exit 1
run estado.mjs; run evolucion.mjs; run elenco-test.mjs; run libro-mostrador.mjs; run parcial.mjs; run flow2.mjs; run arquivo.mjs; run repo.mjs
for s in 1440x780 1920x1080; do for t in senal ficha libro flow pregunta; do run $t.mjs $s; done; done
run senal.mjs 1280x720
if [ ${#falhas[@]} -gt 0 ]; then echo "falharam: ${falhas[*]}"; exit 1; fi
echo done
