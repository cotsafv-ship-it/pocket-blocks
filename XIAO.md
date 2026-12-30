# XIAO RP2040 classroom setup

## First lesson

1. In GitHub Actions, open **Pocket Blocks checks** on the feature branch and download **PocketBlocks**. Extract the whole archive. Open **dist/PocketBlocks.html** for offline simulation and C++ export. The separate **XIAO-examples** archive contains precompiled Blink, StarCatcher, SoundLab, FireflyPass and StartingPose UF2 files.
2. Choose **New → Blink** and **Run**. The tiny RGB light changes every 15 frames, or half a second. Change 15 to 30, predict what will happen, then run the project again.
3. Open **XIAO · C++**. The preview shows just event handlers. **Sketch** downloads a full Arduino-Pico sketch. A build or flash is never triggered by dragging a block.
4. To try the board without installing any tools, use the precompiled **Blink.uf2** and follow First install below. For custom builds, use the helper.

## Build on a classroom computer

Install [Node.js 22.18+](https://nodejs.org/) and [Arduino CLI](https://arduino.github.io/arduino-cli/installation/). Use the [Earle Philhower Arduino-Pico core](https://arduino-pico.readthedocs.io/en/latest/install.html) and a USB data cable. Run the following once per computer. Skip the first line if this URL is already configured.

```sh
arduino-cli config add board_manager.additional_urls https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json
arduino-cli core update-index
arduino-cli core install rp2040:rp2040@6.5.0
```

From the extracted **PocketBlocks** artifact, run `node hardware/studio.mjs`. No npm install is needed in the extracted archive. From the **source checkout** instead, run `npm install` followed by `npm run studio`. Use `npm run build:board` to recreate all five UF2 examples from source.

Open http://127.0.0.1:8787 in desktop Chrome or Edge. Leave the terminal open. Use Export and Import to move projects between file, dev and helper origins. Choose hardware, then **Build UF2**. The helper accepts validated cartridges on loopback and re-generates C++ itself. It has no endpoint for compiling arbitrary C++ or uploading an arbitrary file. It keeps one successful build in memory. Rebuild after edits or switching projects. The build only needs the local toolchain after setup.

## First install and recovery

**Back up the board first.** Flashing installs a native application, replacing existing firmware such as MicroPython and potentially overwriting its filesystem. The flash margin does not preserve previous contents. The ROM bootloader remains available.

1. Use the **standard Seeed Studio XIAO RP2040** only. Unplug other boards. Start with **Board only** and no external wiring.
2. Choose **Download UF2** after a successful build, or use the prebuilt Blink example. Disconnect the board, hold BOOT, plug in USB and release BOOT when **RPI-RP2** appears.
3. Copy the UF2 onto that drive. It disappears on reboot. Check the RGB LED alternates red and blue for Blink.
4. For subsequent builds use **Select port & upload**, confirm the replacement and choose the board. Close any other serial monitor. The browser checks a PocketBlocks firmware banner at 115200, then opens and closes at 1200 baud. The local helper waits up to 15 seconds for one new RP2040 boot drive, checks INFO_UF2.TXT, and copies the checked file. Serial triggers the reset. The ROM accepts the binary over USB mass storage.
5. Keep only this board connected. A banner and drive label cannot prove physical identity. The helper reports a copy, not a verified boot. If reset or auto-mount fails, repeat the manual procedure. Never disconnect during copying. To restore MicroPython use the board-specific MicroPython UF2 and restore your backup.

The helper looks for D–Z on Windows and RPI-RP2 in /Volumes or the usual user media directories on macOS and Linux. Use manual copying on other mount layouts.

## Optional handheld wiring

This is a proposed pin assignment. Check your board and external devices before choosing Handheld. Use 3.3 V logic, a common ground and a compatible 128 × 64 monochrome SSD1306 module with I²C pull-ups to 3.3 V. Never feed 5 V into GPIO. Each button connects its input to ground when pressed. Use a high-impedance piezo or a suitable driver, never a speaker directly on a GPIO.

| Function | Header | RP2040 GPIO |
|---|---|---|
| Left, right, up, down | D0–D3 | 26, 27, 28, 29 |
| SSD1306 SDA and SCL, address 0x3C | D4, D5 | 6, 7 (I²C1) |
| A, B, Menu | D6, D7, D8 | 0, 1, 2 |
| Piezo signal | D10 | 3 |
| Built-in red, green, blue channels | onboard, active low | 17, 16, 25 |

The board-only profile uses no header GPIO. Graphics and button code can still simulate, but only the light is visible on the bare board. The RGB channels offer seven colours and off. The separate addressable NeoPixel and colour displays are outside this profile.

## Resource checks

- The board provides 264 KiB SRAM and 2 MiB flash. The dual Cortex-M0+ runs at up to 133 MHz. This program uses one core. At 30 Hz the frame budget is 33.3 ms. Transferring 1,024 display bytes plus 64 address/control pairs takes at least 25.9 ms at 400 kHz. Verify timing on actual hardware. Overruns skip catch-up bursts.
- The editor accepts 512 blocks and 12 nested levels. The compiler permits 16 repeats per loop and 384 expanded operations across all stacks. Both branches count. A missing condition is false. A repeat executes within the current frame. Use the every-frames event for visible delays. A loose stack is editable but cannot upload.
- The firmware limits the main game object to 2 KiB, including a 1,024-byte screen in handheld mode. Sprites are two to eight constant 8-byte bitmaps. The compiler bounds custom block expansion and rejects recursion, duplicate definitions and missing targets. A linker check includes allocated SRAM sections and stack reservations, excluding the dynamic heap reservation. It caps static use at 192 KiB. Dynamic peak usage and worst-case frame times need physical measurement.
- The UF2 check requires RP2040 family 0xe48bff56, ordered 256-byte pages starting at 0x10000000 and a maximum payload of 1,536 KiB. The file on disk is twice the payload size. The 512 KiB margin is a project policy, not a persistent storage guarantee.
- A 128 × 64 RGB565 display would take 16 KiB per framebuffer and require a suitable driver and faster bus. The current OLED stays one bit per pixel.

[Board specifications](https://wiki.seeedstudio.com/XIAO-RP2040/) · [Pin reference](https://wiki.seeedstudio.com/XIAO-RP2040-with-MicroPython/) · [RP2040 datasheet, section 2.8.4](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf) · [USB reset](https://arduino-pico.readthedocs.io/en/latest/serial.html)

## Classroom checks

Start with **New → Board Check** on the handheld profile. A moving marker and a fixed target test the display. Press all seven buttons individually and look for seven LED colours. A and B request different tones. Menu recentres the marker. Record the behaviour on the actual device. Serial emits maximum step-plus-display microseconds and a count of intervals above 33,333 µs since restart. The figures exclude waiting, serial work and storage commits. They are insufficient to establish OLED refresh rate.

**Save Check** is a separate optional build. Only projects reading D9 enable its pull-up input. The [XIAO variant](https://github.com/earlephilhower/arduino-pico/blob/master/variants/seeed_xiao_rp2040/pins_arduino.h) maps D9 to GPIO 4. A compile-time assertion checks the mapping. There is no free-form pin picker. The simulator checkbox is under Simulator inputs.

Eight unsigned 16-bit slots are shared across games on the board. Browser saves are local to each project ID and excluded from exports. The [Arduino-Pico EEPROM implementation](https://arduino-pico.readthedocs.io/en/latest/eeprom.html) emulates storage using a flash sector and a RAM buffer. The extra 4 KiB allocation occurs only in save-enabled firmware. Unknown nonblank data or a damaged tagged record disables writes. Edits queue for at least two seconds, skip unchanged data and permit at most four commits per power cycle, at least a minute apart. Newer values remain in memory after the limit. Power loss during a write can invalidate the record. Keep a backup and never rely on it as sole storage. Flash wear, transfer recovery and power interruption need bench validation.
