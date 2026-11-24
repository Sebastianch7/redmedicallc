"""Quita de un volcado de datos (`supabase db dump --data-only --use-copy`) los bloques COPY sin filas.

No cargan nada, y algunos (storage.buckets_vectors, storage.vector_indexes) fallan por permisos
cuando el storage del destino es de otra versión. Uso: python3 quitar_copy_vacios.py data.sql data_restaurable.sql
"""
import sys

origen, destino = sys.argv[1], sys.argv[2]
lineas = open(origen, encoding='utf-8').read().split('\n')
salida, quitados, i = [], [], 0
while i < len(lineas):
    if lineas[i].startswith('COPY ') and i + 1 < len(lineas) and lineas[i + 1] == '\\.':
        quitados.append(lineas[i].split(' (')[0])
        i += 2
        continue
    salida.append(lineas[i])
    i += 1
open(destino, 'w', encoding='utf-8').write('\n'.join(salida))
print(f'{len(quitados)} bloques COPY vacíos quitados')
