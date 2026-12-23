#!/usr/bin/env bash
# Mencetak kondisi server untuk bahan analisis. Hanya membaca, tidak perlu root.
# Sengaja tanpa "set -e": bagian yang gagal dilewati, sisanya tetap dicetak.

echo "== Tanggal ==";      date
echo; echo "== OS ==";     grep PRETTY_NAME /etc/os-release | cut -d'"' -f2
echo; echo "== CPU ==";    echo "$(nproc) core"
echo; echo "== Load average (1, 5, 15 menit) =="; cut -d' ' -f1-3 /proc/loadavg
echo; echo "== RAM dan swap =="; free -h
echo; echo "== Disk ==";   df -h /

echo; echo "== Service =="
for s in nginx roombook-backend roombook-frontend; do
  status="$(systemctl is-active "$s" 2>/dev/null)"
  echo "$s: ${status:-tidak diketahui}"
done

echo; echo "== Respons /api/health =="
curl -s -o /dev/null --max-time 10 -w 'HTTP %{http_code} dalam %{time_total} detik\n' \
  http://localhost/api/health || echo "Tidak menjawab"
exit 0
