# Workshop guide

## First playable game

1. Start a blank project. Select a character in Sprites. Return to Blocks.
2. Ask students to predict what will happen if they put D-pad movement under the flag. Try it. Then move it under every frame.
3. Press Run and use the arrows. Change the speed. Ask which number controls how far the sprite travels in a frame.
4. Add a second character using a placement block. Award a point on contact, then move the second sprite away. Ask why leaving the two together awards many points.
5. Save and export a copy. Close the studio and check that the copy can be imported.

An alternative answer using held button events and coordinate changes is also valid. A working result includes controlled movement and one point per collection. Ask faster learners to make the target move. See the README for the Firefly Pass remix.

## Teaching the board

Use Blink first. Compare an event to its generated function, then add a named number and inspect its backing array. Distinguish packed graphics, static memory and actual frame timing. Let students keep unsupported work in the simulator. Use only the documented target and a teacher-approved transfer.

## Planned offline lessons

Movement, collection, scores, conditions, reaction timing, loops, animation, gravity, bouncing, lists, clone shooters, platforms, scenes, procedural mazes, independent design and hardware upload. Interactive assessment, saved lesson progress and teacher templates are roadmap items.

## Adjust the editor for a class

![Starter toolbox and starting pose after dragging the ship](docs/Stage.png)

- Begin in Starter. Press / and type D-pad. Ask students to find the event that repeats movement. A single press of Run should leave the sprite still until an arrow is held.
- Press Stop. Drag the sprite to the right side, then run again. Ask why its position during the last game differs from its new starting point. Try a negative X speed in Starting pose. Use script values to undo all pose overrides for one character.
- Select a block in the script and star it. Find it again in Favourites. Add a comment using Tools to explain the prediction. Copy a script to another sprite and compare how each one responds.
- In Standard, try sending a message to a second sprite. In Advanced, remix Firefly Pass. Try a gentler lift and a wider gap. Predict which change makes recovery easier.
- Switch on XIAO only and check a project in the board tab. A filter hides choices. It preserves any unsupported code already in a student's project.

The mode setting belongs to the browser. On shared machines choose the intended level and clear search before the next group arrives. A screen reader and classroom trials with children remain separate checks.

## Make a character blink

1. Choose Standard, then Sprites. Select Cat and duplicate the first frame.
2. Choose Eraser. Close its eyes in the second frame. Set Ticks to 3. Set the first frame to 30.
3. Click Play. Predict what happens if Speed changes from 100 to 200. Test your prediction.
4. Enable Play on Run or snap Play animation under the flag. Try Onion skin to see the previous frame while drawing.
5. Clear Loop and connect a sound to When my animation ends. Explain why it plays only once.
6. Use Hitbox to draw a rectangle around the body. Let the whiskers cross another sprite and compare the result with Full hitbox.

Try New → Night Bloom. Open the Bud scripts. Find where the flower awards a point. Change how long it stays open. Ask whether this affects the time until the point appears.

Variables → For this sprite creates a local name. Put different numbers in two sprites' local variables called speed. Use a global score to share their results.

## Make a jumping game

1. Choose Standard, open a Blank project and select Sprites. Choose Add a behaviour as editable blocks → Platformer → Add scripts.
2. Run and let the character land. Press A or Z to jump. Try pressing it a second time in the air. Find the block that prevents a double jump.
3. Change gravity from 0.25 to 0.15. Predict whether the character will travel further. Test with the same jump power.
4. Add a second sprite. Draw a wide, thin platform. Place it at mid-height and snap Make me platform under its flag. Jump onto it from below. Change platform to solid and compare.
5. Open Rooftop Relay. Look at Bridge and Thorns. The edge event brings each object back. Change one speed to see how the safe paths change.

## Explore collisions

In Prism Rally, choose Orb and find When first touches. Compare the single point for a return with a continuously repeating contact handler. For a mask exercise give two sprites layer 1 and layer 2. Set their masks to 2 and 1. Predict what changing the second mask to 0 will do.

Movement templates leave existing scripts in place. If two scripts change the same speed, inspect both or undo the entire template. Projectile applies to the bullet sprite. Select a different sprite as the shooter, then press B or X to launch. In Advanced, explore the clone deletion block under the edge event.

## Phase 5 · Drawing and Pulse Check

In New → Pulse Check wait for GO, then tap A. Try pressing early. Run starts over. Change the circle radius and predict the time bar after half a second. Back sits below sprites, front above them. Score and lives are painted last. Pixel sensing reads ink on the selected plane. Display clear removes drawings and covers the backdrop with paper. For scrolling, repaint world points each frame. Text uses uppercase 3 × 5 glyphs.

## Phase 6 · Worlds and Keylight

New → Keylight uses A to begin. Move with arrows, pick up a ring and find the door on each floor. Avoid spikes. A returns from either ending. In Worlds place spawn 1 on another square and Apply. Cells start at 0. Scenes and tiles count from 1. Tile 0 clears a cell. Front tiles determine the cell type when present. Use automatic motion for solid walls. Scene changes cancel old scripts after the end event starts. A paused scene listens for button presses.

## Phase 7 · Programming

New → Beacon Guard uses a function to choose drone positions. Hold A and steer left or right. Intercept four drones. Inspect Drone in Advanced → My Blocks. In Ribbon Run, turn with arrows and survive 24 steps. Reverse into the trail to lose. Run restarts either game. For a reporter, choose a type and name on the definition. Drag a variable into any input of the matching reporter. Use Return on every path. Conditions, Repeat and temporary assignments are allowed inside the function.

## Phase 8 · Visual debugging

Open Debug below the device and select Step. Watch position and speed as you move. Select a movement block in your script and open Tools → How does this work? Try expanding it, inspect the result and Undo. A breakpoint pauses at the end of its frame. Reset it after a workspace reload.

## Phase 9 · Learn

Try Learn → Move on purpose, then the repair version. Students can reach the goal with buttons or any other script. In Lantern Maze, B creates another connected layout. Ask why moving only north or west in the generator cannot form a cycle. Use the teacher notes in each activity.

## Phase 10 · Sound studio

Tap a square to place a note. Tap again to make a rest. Preview plays the pattern once. Apply and press A to play it. Use Stop all sounds to cancel a loop. When sound ends runs only on natural completion. The simulator mute also silences the editor.

## Phase 11 · Board checks and saves

Play Board Check on the simulator. Check colour changes for each key. Try Save Check with A, then stop and press Run. The counter survives locally. Open Simulator inputs to test the optional extra button.

## Phase 12 · Local project library

In Projects, choose Make template and add a goal. Opening a template creates a new project. Export an editable copy to share. Move creates a folder or moves an item out of one. Choose Trash in the filter to restore deleted projects. Earlier versions opens a recovered copy without altering the original.

## Phase 13 · Optional tutor

Select Move, choose Tools → Tutor and predict what a larger speed will do. Check the preview, apply it, play once and Undo. Use a local hint if AI is unavailable. Treat generated advice as a suggestion to test.

In a scrolling level, touching an edge means the edge of the world. Compare **my screen x** to the display width to detect when a sprite scrolls off the display. A checkpoint remembers the camera and the original sprite it followed. Transient clones are removed when restoring a checkpoint.

## Whole numbers in Starter

Create a blank project. Open Events, then put a set-variable block under the flag. In Operators, drop 7 ÷ 2 into the value socket. Ask how many pairs seven counters make. Run the project and check the answer is 3. Change the operator to mod and check that 1 counter remains. Try 8 and 9, and check that pairs × 2 + remainder equals the starting number.

Use the D-pad and A or B for handheld input. Score, lives and end game are in Variables. Pointer controls are preserved for old cartridges only. Text operations still require the simulator. Use the XIAO filter to check which blocks can go on the board.
