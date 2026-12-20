#!/bin/bash
set -e
. "${EMENV:-./emenv.sh}"
cd $OCGW
FILES_YGO="$(grep '^FILES_YGO' scripts/build.sh | cut -d'"' -f2)"
FILES_LUA="$(grep '^FILES_LUA' scripts/build.sh | cut -d'"' -f2)"
mkdir -p lib
em++ -Os -g0 --closure 1 -sASSERTIONS=0 \
  -sMODULARIZE=1 -sALLOW_MEMORY_GROWTH=1 -sMALLOC=emmalloc \
  -fwasm-exceptions -sSUPPORT_LONGJMP=wasm -fno-rtti \
  -sNO_EXIT_RUNTIME=1 -sIMPORTED_MEMORY -sENVIRONMENT=web \
  -sEXPORTED_FUNCTIONS=['_malloc','_free'] \
  -sEXPORTED_RUNTIME_METHODS=['stackSave','stackRestore','stackAlloc','getValue','stringToUTF8','lengthBytesUTF8','HEAP8','HEAPU8'] \
  -I./cpp/ygo/lua/src $FILES_LUA $FILES_YGO ./cpp/wasm.cpp -o lib/ocgcore.sync.mjs
