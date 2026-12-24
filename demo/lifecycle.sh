#!/bin/sh
set -eu
app=.sandbox/school
test ! -e .sandbox/server.pid
test ! -e .sandbox/pages.backup
if test -f .sandbox/pages.json;then mv .sandbox/pages.json .sandbox/pages.backup;fi
cleanup(){
 ./sandbox.sh stop
 if test -f .sandbox/pages.json;then mv .sandbox/pages.json .sandbox/test-pages.json;fi
 if test -f .sandbox/pages.backup;then mv .sandbox/pages.backup .sandbox/pages.json;fi
}
trap cleanup EXIT
cp demo/local.js "$app/config/"
cp demo/{course,removed}.ejs "$app/views/"
cp demo/layout.ejs "$app/views/layouts/course.ejs"
cp dist/*.tgz "$app/"
(cd "$app" && npm uninstall sails-hook-plandalf)
for step in install reinstall removed restore; do
 echo "$step"
 if test "$step" = removed;then
   (cd "$app" && npm uninstall sails-hook-plandalf && test ! -d node_modules/sails-hook-plandalf)
   mv "$app/config/plandalf.js" .sandbox/previous.js
   cp demo/removed.js "$app/config/routes.js"
 else
   cp demo/editor.mjs "$app/"
   cp demo/{routes,plandalf}.js "$app/config/"
   (cd "$app" && npm install ./sails-hook-plandalf-1.0.0.tgz)
 fi
 ./sandbox.sh start
 node demo/check.mjs "$step"
 ./sandbox.sh stop
 if test -f .sandbox/pages.json; then mv .sandbox/pages.json .sandbox/$step.json; fi
 if test "$step" = install; then
   NO_CSP=1 ./sandbox.sh start
   NO_CSP=1 node demo/check.mjs
   ./sandbox.sh stop
 fi
 if test "$step" = reinstall;then (cd "$app";node -e "require('fs').writeFileSync('../pages.json',JSON.stringify(require('./editor.mjs').state))");fi
done
