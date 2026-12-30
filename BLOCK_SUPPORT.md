# Block support

Generated from the editor registry with `node tests/support.mjs > BLOCK_SUPPORT.md`.
The catalogue has 266 entries including legacy import. 93 have a native default.

The editor column lists the first toolbox level that offers each block. Higher levels include the lower levels. Load means a legacy block can be opened and edited. Starter 35 · Standard 222 · Advanced 265.

Default covers validation, simulation or reporter evaluation, and native acceptance or explicit rejection. Round trip covers Blockly import, an edit and export in Chrome. These labels describe test coverage. See DEVELOPMENT_STATUS.md for run results. They do not imply exhaustive gameplay testing.

C++ means the default program has a host syntax test. Browser-only nested expressions, string assignments, pan, missing definitions, recursion and over-budget programs block firmware export. ARM builds exercise five examples. No physical device verification is recorded.

## Budgets

The editor supports 512 nodes per project, 12 levels, up to eight sprites and two MiB imports. The board accepts 384 expanded operations across all scripts including both branches and expanded procedure calls. Its variable bank holds 16 numbers. See HARDWARE.md and TESTING.md.

| Opcode | Category | Block | Editor | Simulator | Board | Automated | Browser | Physical | Limit |
|---|---|---|---|---|---|---|---|---|---|
| loadMap | Worlds | load map … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| tileAt | Worlds | … tile at column … row … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| tileKind | Worlds | type at column … row … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| writeTile | Worlds | on … set column … row … to tile … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| onTile | Worlds | touching a … tile? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| toTile | Worlds | go to column … row … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| gridUnit | Worlds | … of … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| camera | Worlds | camera x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| panBy | Worlds | move camera x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| tracking | Worlds | follow … smoothing … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| viewport | Worlds | camera … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| screenPos | Worlds | my screen … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| switchLevel | Worlds | switch to scene … with … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| levelStart | Events | when scene … begins | Standard | Yes | No | Default | Round trip | No | Simulator only |
| levelEnd | Events | when scene … ends | Standard | Yes | No | Default | Round trip | No | Simulator only |
| levelNo | Worlds | scene number | Standard | Yes | No | Default | Round trip | No | Simulator only |
| resetLevel | Worlds | restart this scene | Standard | Yes | No | Default | Round trip | No | Simulator only |
| pauseLevel | Worlds | … scene | Standard | Yes | No | Default | Round trip | No | Simulator only |
| scenePaused | Worlds | scene paused? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| checkpoint | Worlds | … checkpoint | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sceneValue | Variables | scene variable … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sceneSet | Variables | set scene variable … to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| pen | Drawing | draw in … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| plane | Drawing | drawing layer … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| space | Drawing | draw in … coordinates | Standard | Yes | No | Default | Round trip | No | Simulator only |
| erase | Drawing | clear … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| dot | Drawing | pixel x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| pixelAt | Drawing | ink at x … y … ? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| segment | Drawing | line from … … to … … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| rectangle | Drawing | … rectangle x … y … width … height … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| circle | Drawing | … circle x … y … radius … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| triangle | Drawing | triangle … … to … … to … … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| stamp | Drawing | stamp … at x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| printText | Drawing | print … at x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| printNumber | Drawing | show number … at x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| meter | Drawing | … bar … of … x … y … width … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| dither | Drawing | shading … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| screenFx | Drawing | … for … ticks | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sparks | Drawing | scatter … sparks at x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| flicker | Drawing | flicker for … ticks | Standard | Yes | No | Default | Round trip | No | Simulator only |
| physics | Physics | motion … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| surface | Physics | make me … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| accel | Physics | acceleration x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| gravity | Physics | gravity … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| friction | Physics | horizontal friction … % | Standard | Yes | No | Default | Round trip | No | Simulator only |
| maxSpeed | Physics | limit speed per axis … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| speedX | Physics | set x speed to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| speedY | Physics | set y speed to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| vx | Physics | x speed | Standard | Yes | No | Default | Round trip | No | Simulator only |
| vy | Physics | y speed | Standard | Yes | No | Default | Round trip | No | Simulator only |
| jump | Physics | jump if grounded, power … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| grounded | Physics | on ground? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| blocked | Physics | blocked at … ? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| edgeMode | Physics | at screen edge … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| rebound | Physics | bounce off solids … % | Standard | Yes | No | Default | Round trip | No | Simulator only |
| collisionLayer | Physics | collision layer … mask … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| pixelTest | Physics | detect overlap by … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| group | Physics | join group … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| touchingGroup | Physics | touching group … ? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| countGroup | Physics | visible in group … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| follow | Physics | follow … at speed … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| shoot | Physics | launch … at speed x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| enter | Events | when … first touches … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| leave | Events | when … stops touching … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| steps | Motion | move … steps | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| right | Motion | turn ↻ … degrees | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| left | Motion | turn ↺ … degrees | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| go | Motion | go to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| goXY | Motion | go to x … y … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| glide | Motion | glide … secs to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| glideXY | Motion | glide … secs to x … y … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| point | Motion | point in direction … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| towards | Motion | point towards … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| changex | Motion | change x by … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| setx | Motion | set x to … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| changey | Motion | change y by … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| sety | Motion | set y to … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| bounce | Motion | if on edge, bounce | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| rotation | Motion | set rotation style … | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| x | Motion | x position | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| y | Motion | y position | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| direction | Motion | direction | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| steer | Motion | move … speed … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| place | Motion | put … at x … y … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| move | Motion | move … by x … y … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| drift | Motion | velocity of … x … y … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| scatter | Motion | send … to … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| sayFor | Looks | say … for … seconds | Standard | Yes | No | Default | Round trip | No | Simulator only |
| say | Looks | say … | Starter | Yes | No | Default | Round trip | No | Simulator only |
| thinkFor | Looks | think … for … seconds | Standard | Yes | No | Default | Round trip | No | Simulator only |
| think | Looks | think … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| animate | Looks | play animation … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| playback | Looks | … animation | Standard | Yes | No | Default | Round trip | No | Simulator only |
| wearFrame | Looks | wear costume … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| frameTo | Looks | switch to frame … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| frameIndex | Looks | frame number | Standard | Yes | No | Default | Round trip | No | Simulator only |
| animationDone | Looks | animation finished? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| animationEnd | Events | when my animation ends | Standard | Yes | No | Default | Round trip | No | Simulator only |
| costume | Looks | switch costume to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| nextCostume | Looks | next costume | Standard | Yes | No | Default | Round trip | No | Simulator only |
| scene | Looks | switch backdrop to … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| sceneWait | Looks | switch backdrop to … and wait | Standard | Yes | No | Default | Round trip | No | Simulator only |
| nextScene | Looks | next backdrop | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| grow | Looks | change size by … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sizeTo | Looks | set size to … % | Standard | Yes | No | Default | Round trip | No | Simulator only |
| changeEffect | Looks | change … effect by … | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| effect | Looks | set … effect to … | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| clearEffects | Looks | clear graphic effects | Standard | Yes | No | Default | Round trip | No | Simulator only |
| reveal | Looks | show | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| hide | Looks | hide | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| tile | Looks | tile … to … | Standard | Yes | C++ | Default | Round trip | No | Solid rectangular strip |
| show | Looks | … … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| layer | Looks | go to … layer | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| layers | Looks | go … … layers | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| costumeInfo | Looks | costume … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| backdrop | Looks | backdrop … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| size | Looks | size | Standard | Yes | No | Default | Round trip | No | Simulator only |
| soundWait | Sound | play sound … until done | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sequence | Sound | play steps … at … bpm … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| noteBeat | Sound | play MIDI note … for … beats | Standard | Yes | No | Default | Round trip | No | Simulator only |
| restBeat | Sound | rest … beats | Standard | Yes | No | Default | Round trip | No | Simulator only |
| tempoTo | Sound | set tempo to … bpm | Standard | Yes | No | Default | Round trip | No | Simulator only |
| tempo | Sound | tempo | Standard | Yes | No | Default | Round trip | No | Simulator only |
| soundEnd | Events | when sound ends | Standard | Yes | No | Default | Round trip | No | Simulator only |
| tone | Sound | start sound … | Starter | Yes | C++ | Default | Round trip | No | One voice on device |
| beep | Sound | play … Hz for … seconds | Standard | Yes | C++ | Default | Round trip | No | 100 to 8000 Hz |
| silence | Sound | stop all sounds | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| effectBy | Sound | change … effect by … | Advanced | Yes | C++ | Default | Round trip | No | Pitch only on board |
| soundFx | Sound | set … effect to … | Advanced | Yes | C++ | Default | Round trip | No | Pitch only on board |
| resetFx | Sound | clear sound effects | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| volumeBy | Sound | change volume by … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| volumeTo | Sound | set volume to … % | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| volume | Sound | volume | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| start | Events | when ⚑ clicked | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| keyEvent | Events | when … key pressed | Standard | Yes | No | Default | Round trip | No | Simulator only |
| click | Events | when this sprite clicked | Standard | Yes | No | Default | Round trip | No | Simulator only |
| stageClick | Events | when stage clicked | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sceneEvent | Events | when backdrop switches to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| above | Events | when … > … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| receive | Events | when I receive … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| broadcast | Events | broadcast … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sendWait | Events | broadcast … and wait | Standard | Yes | No | Default | Round trip | No | Simulator only |
| tick | Events | every frame | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| held | Events | while … held | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| press | Events | when … pressed | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| hit | Events | when … touches … | Starter | Yes | C++ | Default | Round trip | No | One dispatch per participant per frame |
| miss | Events | when … exits … … | Starter | Yes | C++ | Default | Round trip | No | Anchor leaves bounds |
| every | Events | every … frames | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| wait | Control | wait … seconds | Standard | Yes | No | Default | Round trip | No | Simulator only |
| repeat | Control | repeat … | Starter | Yes | C++ | Default | Round trip | No | 1 to 16 |
| forever | Control | forever | Standard | Yes | No | Default | Round trip | No | Simulator only |
| if | Control | if … then | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| branch | Control | if … then | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| waitUntil | Control | wait until … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| until | Control | repeat until … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| stop | Control | stop … | Standard | Yes | No | Default | Round trip | No | Stops scripts |
| cloneStart | Control | when I start as a clone | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| clone | Control | create clone of … | Advanced | Yes | No | Default | Round trip | No | 16 live clones |
| removeClone | Control | delete this clone | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| touching | Sensing | touching … ? | Starter | Yes | No | Default | Round trip | No | Simulator only |
| colour | Sensing | touching colour … ? | Advanced | Yes | No | Default | Round trip | No | Previous rendered frame |
| colours | Sensing | colour … is touching … ? | Advanced | Yes | No | Default | Round trip | No | Previous rendered frame |
| distance | Sensing | distance to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| ask | Sensing | ask … and wait | Standard | Yes | No | Default | Round trip | No | Local text entry |
| answer | Sensing | answer | Standard | Yes | No | Default | Round trip | No | Simulator only |
| key | Sensing | key … pressed? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| pressed | Sensing | button … down? | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| mouse | Sensing | mouse down? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| mx | Sensing | mouse x | Standard | Yes | No | Default | Round trip | No | Simulator only |
| my | Sensing | mouse y | Standard | Yes | No | Default | Round trip | No | Simulator only |
| drag | Sensing | set drag mode … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| loud | Sensing | loudness | Advanced | Yes | No | Default | Round trip | No | Simulated level |
| timer | Sensing | timer | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| resetTimer | Sensing | reset timer | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| attribute | Sensing | … of … | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| current | Sensing | current … | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| days | Sensing | days since 2000 | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| user | Sensing | username | Advanced | Yes | No | Default | Round trip | No | Local nickname |
| plus | Operators | … + … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| minus | Operators | … − … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| times | Operators | … × … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| divide | Operators | … ÷ … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| random | Operators | pick random … to … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| gt | Operators | … > … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| lt | Operators | … < … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| eq | Operators | … = … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| gte | Operators | … ≥ … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| lte | Operators | … ≤ … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| ne | Operators | … ≠ … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| and | Operators | … and … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| or | Operators | … or … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| not | Operators | not … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| join | Operators | join … … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| letter | Operators | letter … of … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| length | Operators | length of … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| contains | Operators | … contains … ? | Standard | Yes | No | Default | Round trip | No | Simulator only |
| mod | Operators | … mod … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| round | Operators | round … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| math | Operators | … of … | Advanced | Yes | C++ | Default | Round trip | No | See budgets |
| pow | Operators | … ^ … | Advanced | Yes | C++ | Default | Round trip | No | See budgets |
| min | Operators | min … … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| max | Operators | max … … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| pi | Operators | π | Advanced | Yes | C++ | Default | Round trip | No | See budgets |
| text | Operators | text … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| truth | Operators | … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| number | Operators | … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| compare | Operators | … … … | Load | Yes | C++ | Default | Round trip | No | Legacy import |
| local | Variables | my … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| setLocal | Variables | set my … to … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| changeLocal | Variables | change my … by … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| variable | Variables | … | Starter | Yes | C++ | Default | Round trip | No | 16 numeric names on board |
| assign | Variables | set … to … | Starter | Yes | C++ | Default | Round trip | No | Numeric values on board |
| increment | Variables | change … by … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| showVar | Variables | show variable … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| hideVar | Variables | hide variable … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| read | Variables | … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| set | Variables | set counter to … | Standard | Yes | C++ | Default | Round trip | No | Bounded float |
| add | Variables | change counter by … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| list | Lists | … | Standard | Yes | No | Default | Round trip | No | 128 items |
| append | Lists | add … to … | Standard | Yes | No | Default | Round trip | No | 128 items |
| delete | Lists | delete … of … | Standard | Yes | No | Default | Round trip | No | 128 items |
| clear | Lists | delete all of … | Standard | Yes | No | Default | Round trip | No | 128 items |
| insert | Lists | insert … at … of … | Standard | Yes | No | Default | Round trip | No | 128 items |
| replace | Lists | replace item … of … with … | Standard | Yes | No | Default | Round trip | No | 128 items |
| item | Lists | item … of … | Standard | Yes | No | Default | Round trip | No | 128 items |
| index | Lists | item # of … in … | Standard | Yes | No | Default | Round trip | No | 128 items |
| count | Lists | length of … | Standard | Yes | No | Default | Round trip | No | 128 items |
| includes | Lists | … contains … ? | Standard | Yes | No | Default | Round trip | No | 128 items |
| showList | Lists | show list … | Standard | Yes | No | Default | Round trip | No | 128 items |
| hideList | Lists | hide list … | Standard | Yes | No | Default | Round trip | No | 128 items |
| function3 | My Blocks | define … … with A B C | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| result3 | My Blocks | … of … … … | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| test3 | My Blocks | … of … … … ? | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| parameter | My Blocks | input … | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| temp | My Blocks | temporary … | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| letTemp | My Blocks | set temporary … to … | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| giveBack | My Blocks | return … | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| giveTruth | My Blocks | return condition … | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| finishCall | My Blocks | leave this command | Advanced | Yes | No | Default | Round trip | No | Depth 8 |
| freeze | Variables | define constant … as … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| constant | Variables | constant … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| whileTrue | Control | while … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| rangeLoop | Control | for … from … to … step … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| eachItem | Lists | for each … in … | Standard | Yes | No | Default | Round trip | No | 128 items |
| loopValue | Control | loop value … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| loopExit | Control | … loop | Standard | Yes | No | Default | Round trip | No | Simulator only |
| define | My Blocks | define … with input | Advanced | Yes | C++ | Default | Round trip | No | Depth 8 |
| call | My Blocks | run … with … | Advanced | Yes | C++ | Default | Round trip | No | Single numeric input on board |
| argument | My Blocks | input | Advanced | Yes | C++ | Default | Round trip | No | One input |
| inputNumber | My Blocks | input as number | Advanced | Yes | C++ | Default | Round trip | No | Depth 8 |
| defineSimple | My Blocks | define … | Advanced | Yes | C++ | Default | Round trip | No | Depth 8 |
| callSimple | My Blocks | run … | Advanced | Yes | C++ | Default | Round trip | No | Depth 8 |
| defineBool | My Blocks | define … with condition | Advanced | Yes | C++ | Default | Round trip | No | Depth 8 |
| callBool | My Blocks | run … with condition … | Advanced | Yes | C++ | Default | Round trip | No | Depth 8 |
| argumentBool | My Blocks | condition | Advanced | Yes | C++ | Default | Round trip | No | Depth 8 |
| toNumber | Operators | number from … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| sameText | Operators | … equals … | Standard | Yes | No | Default | Round trip | No | Simulator only |
| stageInfo | Sensing | … of Stage | Advanced | Yes | No | Default | Round trip | No | Simulator only |
| score | Game | change score by … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| life | Game | change lives by … | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| hud | Game | score and lives … | Standard | Yes | C++ | Default | Round trip | No | See budgets |
| end | Game | end game | Starter | Yes | C++ | Default | Round trip | No | See budgets |
| saveSlot | Board | remember … as … | Advanced | Yes | C++ | Default | Round trip | No | See budgets |
| saved | Board | remembered … | Advanced | Yes | C++ | Default | Round trip | No | See budgets |
| auxButton | Board | extra button D9 down? | Advanced | Yes | C++ | Default | Round trip | No | See budgets |
| led | Board | set RGB light to … | Advanced | Yes | C++ | Default | Round trip | No | See budgets |
