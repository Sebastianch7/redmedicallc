#!/bin/bash
# Suite en navegador contra la COPIA restaurada (Supabase local + apps en 5181/5182/5183).
cd "$(dirname "$0")"
for p in p1_admin p2_urgencia p3_agenda_marca_api p4_portal_dir; do echo "== $p"; node $p.js; done 2>&1 | tee resultado.txt
echo; echo "TOTAL: $(grep -c '^OK' resultado.txt) OK, $(grep -c '^FALLA' resultado.txt) FALLA"
