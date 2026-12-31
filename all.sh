#!/bin/bash
# Every check, in parallel lanes. Build first. Do not build while this runs.
cd "$(dirname "$0")"; F=$(mktemp)
ck(){ local o; if o=$(timeout 110 node "$1" 2>&1); then echo "ok    $1"; else echo "FAIL  $1"; echo "$o" | tail -15; echo "$1" >> "$F"; fi; }
lane(){ for t in "$@"; do ck "$t"; done; }
lane filt.mjs limitt.mjs caret.mjs storetest.mjs backupt.mjs mirrort.mjs alertst.mjs fuelt.mjs r3t.mjs triptest.mjs bookt.mjs newt.mjs synct.mjs & lane r2.js r3.js r4.js r5.js r8.js test.js & lane r9.js r10.js r14.js r24.js r25.js r26.js r27.js r28.js r30.js r31.js r32.js & lane r6.js r7.js r11.js r12.js r19.js r20.js & lane r29.js r13.js r15.js r16.js r17.js & lane r18.js r21.js r22.js r23.js & wait
[ -s "$F" ] && { echo "Failed: $(tr '\n' ' ' < "$F")"; exit 1; }; echo "All checks passed"
