# Smooth Remastered player rocket turns

The user approved smoothly turning the player's Remastered rocket and its flame along the flight arc, preserving speed and collisions.

Keep the existing interpolated positions and measured velocities. Smooth the body angle separately between each pair of measured directions, taking the shortest angular route with zero angular speed at the tick boundaries. The current Hermite tangent is continuous but can overshoot the next direction and briefly turn back; smoothing that tangent over time would add state, frame-rate dependence and lag. Direct smooth angle interpolation avoids those costs.

Enable this presentation only for the Remastered player rocket. Preserve hostile rockets, VR's existing sampling, native platforms, source simulation, launch direction, smoke lifetime and reset behavior. The same sampled pose must drive the body, attached flame and emitted nozzle position. No dependencies, commits or deployment.

Verify monotonic turns through rising, level and falling segments in both directions, shortest turns across ±π, exact position/velocity preservation, frozen clocks and projectile replacement. Check real Canvas drawing at both scales in Chromium, Firefox and WebKit, run legacy checks, npm test and the production build.
