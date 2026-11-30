
#!/usr/bin/env bash

# Sentinel response controller
# Version 2: Threshold-based DRY-RUN
# No firewall changes are performed.

set -u

BASE_DIR="$HOME/Sentinel"
ALERT_FILE="$BASE_DIR/logs/alert_json.txt"
WHITELIST="$BASE_DIR/scripts/whitelist.txt"
RESPONSE_LOG="$BASE_DIR/logs/response.log"

THRESHOLD=5
WINDOW=10

mkdir -p "$BASE_DIR/logs"
touch "$RESPONSE_LOG"

for file in "$ALERT_FILE" "$WHITELIST"; do
    if [[ ! -r "$file" ]]; then
        echo "ERROR: Cannot read $file"
        exit 1
    fi
done

declare -A COUNTS
declare -A FIRST_SEEN

echo "===== Sentinel Threshold Dry-Run: $(date '+%F %T') =====" >> "$RESPONSE_LOG"

while IFS= read -r line; do
    [[ -z "$line" ]] && continue

    SRC_IP=$(jq -r '.src_addr // empty' <<< "$line" 2>/dev/null)
    PROTO=$(jq -r '.proto // empty' <<< "$line" 2>/dev/null)
    MSG=$(jq -r '.msg // "Unknown alert"' <<< "$line" 2>/dev/null)

    [[ -z "$SRC_IP" || -z "$PROTO" ]] && continue

    if ! python3 -c 'import ipaddress,sys; ipaddress.ip_address(sys.argv[1])' "$SRC_IP" 2>/dev/null; then
        echo "[INVALID] $SRC_IP | Invalid IP" >> "$RESPONSE_LOG"
        continue
    fi

    if grep -Fxq "$SRC_IP" "$WHITELIST"; then
        echo "[WHITELIST] $SRC_IP | Ignored" >> "$RESPONSE_LOG"
        continue
    fi

    if [[ "$PROTO" != "TCP" ]]; then
        echo "[IGNORED] $SRC_IP | Protocol=$PROTO" >> "$RESPONSE_LOG"
        continue
    fi

    NOW=$(date +%s)

    if [[ -z "${FIRST_SEEN[$SRC_IP]+x}" ]] || (( NOW - FIRST_SEEN[$SRC_IP] > WINDOW )); then
        COUNTS["$SRC_IP"]=1
        FIRST_SEEN["$SRC_IP"]=$NOW
    else
        COUNTS["$SRC_IP"]=$(( COUNTS["$SRC_IP"] + 1 ))
    fi

    COUNT=${COUNTS[$SRC_IP]}

    echo "[COUNT] $SRC_IP | TCP alerts=$COUNT/$THRESHOLD" >> "$RESPONSE_LOG"

    if (( COUNT >= THRESHOLD )); then
        echo "[DRY-RUN] Threshold reached for $SRC_IP | $COUNT alerts | $MSG | No block performed" >> "$RESPONSE_LOG"
        COUNTS["$SRC_IP"]=0
        FIRST_SEEN["$SRC_IP"]=$NOW
    fi

done < "$ALERT_FILE"

echo "===== Sentinel Threshold Dry-Run Finished: $(date '+%F %T') =====" >> "$RESPONSE_LOG"

echo "Sentinel threshold dry-run completed."
echo "Review: $RESPONSE_LOG"
