# every check at every size, one after the other: bash todo.sh
run() { echo "== $*"; node "$@" > out/log.txt 2>&1; c=$?; grep "FAIL\|PROB\|BAD\|ERROR\|Error" out/log.txt; echo "exit $c"; }
run estado.mjs; run evolucion.mjs; run elenco-test.mjs; run libro-mostrador.mjs; run parcial.mjs; run flow2.mjs; run arquivo.mjs; run repo.mjs
for s in 1440x780 1920x1080; do for t in senal ficha libro flow pregunta; do run $t.mjs $s; done; done
run senal.mjs 1280x720
echo done
