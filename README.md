# Ocho Sports

Five 3D arcade sports in one browser game. Choose a cover, then select **Play now** or **How to play**. Press **P** or **Esc** to pause, review controls, restart or switch games.

[**Download the offline version**](https://github.com/tbenitz/Ocho-Sports/raw/refs/heads/main/Ocho-Sports-Offline.html) and open the saved HTML file in Chrome. It contains all five games, their artwork, fonts and audio. WebGL 2 is required. On a phone, landscape mode gives you more space to play.

![Pocket Kick cover art](art/kick.webp)

## Game lineup

| Game | How to win | Controls |
| --- | --- | --- |
| Pocket Kick | Score 9 against the CPU. The 8 ball is worth 2 and the glowing pocket adds 1. Score combinations by knocking one ball into another. | WASD or arrows to move, Space to kick toward the guide, Shift to dash. Click to aim a custom kick. |
| Moto Mallet | Win a two-on-two polo match by scoring 3 goals. Ride up the side ramps and hit airborne passes. | WASD or arrows to steer, Shift to boost, Space to strike, E to pass. |
| Rebound Rush | Score 40 points with 10 basketballs. Banks add 3 each. Swishes and streaks add more. | Drag to aim and release to shoot. Use Q and E to select a route. Or adjust with WASD or arrows and shoot with Space. |
| Slapshot Golf | Beat your CPU rival to the cup on at least 2 of 3 holes. Both of you can shoot at any time. | A and D or left and right to aim, hold Space to charge and release to hit. Or hold and drag sideways, then release. |
| Puck Pocket | Reach 7 by scoring in the two red pockets. Defend the lime pockets. Puck-to-puck combinations score 2. | Mouse, touch or WASD to move. Click, tap or press Space near a puck for a power shot. |

The games support touch input. Pocket Kick and Moto Mallet have an on-screen stick and buttons. **My records** shows your best scores and wins for completed rounds in this browser. There are no accounts or online opponents.

## Slapshot Golf

**Play now** and **New course** each generate a fresh three-hole course. Each hole varies in length, fairway shape, green size, water and bunker placement. The mini-map shows both racers. Sand and rough slow the puck, and hitting water or leaving the course returns you to the previous shot. A fast shot can bounce off the pin.

To try the same course again, select **Restart** while paused or **Replay course** on the results screen.

## Hosting and maintenance

For GitHub Pages, choose **Deploy from a branch** with **main** and **/ (root)**. The hosted version serves index.html with relative paths. It loads only the selected game's code and shares the renderer across games. All assets are in this repository.

The standalone HTML is already built. After editing the source files, maintainers can regenerate it with Node, esbuild 0.28.2 and `node build-offline.cjs`. The web version runs directly from the repository with no build step.

Three.js r170 is distributed under the [MIT license](THREE-LICENSE.txt). Barlow and Barlow Condensed are distributed under the [SIL Open Font License](BARLOW-LICENSE.txt).
