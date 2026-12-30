for p in base fire glow; do rm -f d_$p; python3 board.py $p .78 48 > r_$p.log 2>&1 && touch d_$p; done
