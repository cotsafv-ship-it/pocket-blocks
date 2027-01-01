# Star Catcher

## 01 | 0-5 min | Star Catcher
A 35-minute trainer guide for primary pupils. Build a game where the ship catches stars, scores points and loses a life for each miss.

### Before pupils arrive
1. Open https://byteblox.netlify.app on each pair's device. Use a keyboard or the on-screen controls. No board is needed.
2. On your demonstration screen, choose Projects > Import project and open star-catcher.pocket. Press Run and leave the controls alone. The first star lands on the ship and the score reaches 1.
3. Press Stop and then Run. Hold Right immediately. The star misses and three lives become two. Stop again before building.

### Give pupils a job
1. Pair a driver who moves blocks with a navigator who reads the next step. Swap after the first working controls.
2. Ask the class to point to the ship and the star. Ask what should happen if they touch, then what should happen if they miss.
3. Choose New > Blank project. Name it Star Catcher. Use Blocks, Starter and Sprite 1. Clear the block search. Stay on Sprite 1 throughout.

> Say | The ship is Sprite 1. The star is Sprite 2. In the built-in Star Catcher demo they are called Pilot and Star. Use the names on your screen.

> Check | Each pair can show you the flag stack and every frame. Keep both. Drag each new piece under its parent until the join lights up, then release.

## 02 | 5-15 min | Get the ship moving
The flag sets things up once. Every frame checks the controls about 30 times a second. Build two separate stacks.

### 1. Set the starting positions
1. Keep the existing flag. Edit the white y input in the existing blue put block from 28 to 54. Press Enter. Keep x at 60.
2. From Appearance, insert switch backdrop to Orbit under the flag. Use Movement for the next put and velocity blocks. Choose Sprite 2 in both dropdowns.
3. From Variables, add score and lives on. Press Run. The star falls straight down. Stop after it reaches the ship. It cannot score yet.

```blocks
Events | when [flag] clicked
Appearance | switch backdrop to [Orbit]
Movement | put [Sprite 1] at x [60] y [54]
Movement | put [Sprite 2] at x [60] y [12]
Movement | velocity of [Sprite 2] x [0] y [1]
Variables | score and lives [on]
```

### 2. Steer the ship
1. Under the existing every frame, snap Movement's move D-pad speed block. Open D-pad and choose the horizontal arrows. Set speed to 3.
2. Run. Hold Left, then Right. Release the keys and press Stop. Swap driver and navigator.

```blocks
Events | every frame
Movement | move [<->] speed [3]
```

> Ask | Both x values are 60. Where will the star land? A larger y is lower on the screen. The star starts at 12 and moves down by 1 each frame.

> Fix | If the ship jumps back, check that put is under the flag. If the star is missing, check that the second put targets Sprite 2.

## 03 | 15-25 min | Make every catch count
Drag two new yellow Events blocks into empty space. Each starts a separate stack. Keep the two earlier stacks intact.

### 3. Reward a catch
1. Choose when Sprite 1 touches Sprite 2. Snap on change score by from Variables, send from Movement and start sound from Sound.
2. Change anywhere to top. Press Run without steering. Watch the score reach 1 and the star reappear at the top. Press Stop.

```blocks
Events | when [Sprite 1] touches [Sprite 2]
Variables | change score by [1]
Movement | send [Sprite 2] to [top]
Sound | start sound [ping]
```

### 4. Give a miss a consequence
1. Choose the exits event. Set all three dropdowns as shown. Change always to unless touching so a catch at the bottom does not also cost a life.
2. Add change lives by from Variables. Check the minus sign. Add a second send block from Movement and select top.

```blocks
Events | when [Sprite 2] exits [bottom] [unless touching]
Variables | change lives by [-1]
Movement | send [Sprite 2] to [top]
```

> Test | Press Run and immediately hold Right. The first miss should leave 0 points and 2 lives. Keep avoiding stars until Game over, then press Run for a fresh round.

> Ask | Why send the star away after a catch? While two sprites overlap, the event can fire again on the next frame. Moving the star prevents extra points.

## 04 | 25-35 min | Play, explain and save
A working four-stack game is enough. Let confident pairs add two short dashes, then ask everyone to demonstrate their game.

### 5. Optional challenge
1. Add two separate when pressed events. Use Movement's move by x and y block, not the D-pad block. Make A move left and B move right.
2. Run and tap Z for A, then X for B. The ship should move ten pixels left and return. Try holding a key. A press triggers just once.

```blocks
Events | when [A] pressed
Movement | move [Sprite 1] by x [-10] y [0]

Events | when [B] pressed
Movement | move [Sprite 1] by x [10] y [0]
```

### 6. Diagnose together
1. No movement? Press Run, click outside the number field and check that the blue control block is snapped to every frame.
2. Score races up? Check the catch stack sends Sprite 2 to top. Losing lives on catches? Check bottom and unless touching.
3. Star stuck at the bottom? Check the miss stack has its own send block. For an easier round, slow the ship to 2 if pupils keep overshooting.

> Show me | Ask each pair to demonstrate one catch and one miss. Ask which event runs once and which keeps checking. Listen for the flag and every frame.

> Save | Press Stop and Save. Wait for Saved locally. Use Export project beside Save to keep a .pocket copy. Try Projects > Import project to reopen it on another device.
