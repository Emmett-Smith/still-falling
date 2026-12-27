#!/bin/sh
# the same C files, for the browser
Z="${ZIG:-../_scratch/venv/bin/python -m ziglang cc}"
$Z -target wasm32-wasi -mexec-model=reactor -O3 -msimd128 -ffp-contract=off -Wl,--strip-all -Wl,--export=malloc -Wl,--export=free \
 -Wl,--export=sat_size -Wl,--export=sats_load -Wl,--export=sats_at -Wl,--export=screen -Wl,--export=air_init -Wl,--export=decay -Wl,--export=air \
 -o build/orbit.wasm src/sgp4.c src/lib.c src/screen.c src/decay.c && ls -la build/orbit.wasm
