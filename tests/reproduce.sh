#!/bin/bash
set -eu
sha256sum -c deps/model.sha256
node tests/check.mjs
node run.mjs
python3 summarize.py
node tests/collapse.mjs
node trace.mjs 541 rate 97
sha256sum -c deps/expected.sha256
python3 build.py
if [ "${1:-}" = --browser ];then bash tests/webcheck.sh;fi
