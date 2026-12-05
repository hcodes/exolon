# Turret bullet visibility

The saved energy-point artwork includes a soft halo and a small bright core. Drawing the entire texture into the original 2×2 gameplay body reduced the core below a readable pixel at normal scale.

Remastered now draws that same texture once in a 6×6 rectangle, offset by (-2,-2) from the original top-left. Its visual center remains the original body center `(x*2+1,y+1)`. The model retains the 2×2 body, trajectory, speed, timing and collision behavior. No sprite asset or procedural duplicate is added.

`source-native.png` represents the original two-pixel square (`0xc0,0xc0`). The [updated operations comparison](../operations-2026-11-28/enemyShot-comparison.png) records source size and display size separately. The regression checks actual bright-core pixels at 1×, 2× and 4× scales, both directions, and the unchanged source center.
