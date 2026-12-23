$env:TEMP=$env:TMP=(Get-Location).Path
foreach ($id in 'Codex','OMP') {
  ./runtime/node.exe proof1/regress.mjs $id
}
./runtime/node.exe proof1/ledger.mjs
./runtime/node.exe proof1/chrome.mjs
