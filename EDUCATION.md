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
