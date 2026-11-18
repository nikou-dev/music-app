build:
npm run build:win

sign:
py -m castlabs_evs.vmp sign-pkg "dist\win-unpacked"
