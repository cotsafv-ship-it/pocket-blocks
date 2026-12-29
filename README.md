# Pocket Blocks

Pocket Blocks is a planned browser editor and programmable handheld for STEM workshops. Students will assemble a console, build their own 2D games and take the console home. They should be able to keep editing and uploading games for free, without an AI subscription.

## First playable demo

1. Describe a game in plain language, such as “Catch falling stars with a basket.”
2. Generate a playable project and inspect its logic in blocks or text.
3. Change how fast the stars fall and test the change in the browser simulator.
4. Save the project locally, reopen it and upload it over USB-C.
5. Play on the handheld and check that movement, scoring and the edited speed match the simulator.

The example is a test case. Students should be able to start from a blank project and invent their own rules.

## Prototype work

| Area | First task |
| --- | --- |
| Editor | Connect input, movement and collision blocks to a live preview. |
| Runtime and firmware | Run the same game logic in the simulator and on the board. |
| Hardware | Test a display, D-pad, action buttons and buzzer before designing the KiCad PCB. |
| AI integration | Generate editable projects that students can continue working on with AI turned off. |

The RP2040 is a candidate. Display type, battery design and final board cost are still open. The manufacturing target is S$10–15 per unit.
