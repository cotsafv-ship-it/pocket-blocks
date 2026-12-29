# Block support

Generated from the editor registry with `node tests/support.mjs > BLOCK_SUPPORT.md`.
The catalogue has 167 entries including legacy import. 90 have a native default.

Default covers validation, simulation or reporter evaluation, and native acceptance or explicit rejection. Round trip covers Blockly import, an edit and export in Chrome. These labels describe test coverage. See DEVELOPMENT_STATUS.md for run results. They do not imply exhaustive gameplay testing.

C++ means the default program has a host syntax test. Browser-only nested expressions, string assignments, pan, missing definitions, recursion and over-budget programs block firmware export. ARM builds exercise four examples. No physical device verification is recorded.

## Budgets

The editor supports 512 nodes per project, 12 levels, up to eight sprites and two MiB imports. The board accepts 384 expanded operations across all scripts including both branches and expanded procedure calls. Its variable bank holds 16 numbers. See HARDWARE.md and TESTING.md.

| Opcode | Category | Block | Editor | Simulator | Board | Automated | Browser | Physical | Limit |
|---|---|---|---|---|---|---|---|---|---|
| steps | Motion | move … steps | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| right | Motion | turn ↻ … degrees | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| left | Motion | turn ↺ … degrees | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| go | Motion | go to … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| goXY | Motion | go to x … y … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| glide | Motion | glide … secs to … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| glideXY | Motion | glide … secs to x … y … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| point | Motion | point in direction … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| towards | Motion | point towards … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| changex | Motion | change x by … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| setx | Motion | set x to … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| changey | Motion | change y by … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| sety | Motion | set y to … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| bounce | Motion | if on edge, bounce | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| rotation | Motion | set rotation style … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| x | Motion | x position | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| y | Motion | y position | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| direction | Motion | direction | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| steer | Motion | move … speed … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| place | Motion | put … at x … y … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| move | Motion | move … by x … y … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| drift | Motion | velocity of … x … y … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| scatter | Motion | send … to … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| sayFor | Looks | say … for … seconds | Yes | Yes | No | Default | Round trip | No | Simulator only |
| say | Looks | say … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| thinkFor | Looks | think … for … seconds | Yes | Yes | No | Default | Round trip | No | Simulator only |
| think | Looks | think … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| costume | Looks | switch costume to … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| nextCostume | Looks | next costume | Yes | Yes | No | Default | Round trip | No | Simulator only |
| scene | Looks | switch backdrop to … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| sceneWait | Looks | switch backdrop to … and wait | Yes | Yes | No | Default | Round trip | No | Simulator only |
| nextScene | Looks | next backdrop | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| grow | Looks | change size by … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| sizeTo | Looks | set size to … % | Yes | Yes | No | Default | Round trip | No | Simulator only |
| changeEffect | Looks | change … effect by … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| effect | Looks | set … effect to … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| clearEffects | Looks | clear graphic effects | Yes | Yes | No | Default | Round trip | No | Simulator only |
| reveal | Looks | show | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| hide | Looks | hide | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| tile | Looks | tile … to … | Yes | Yes | C++ | Default | Round trip | No | Solid rectangular strip |
| show | Looks | … … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| layer | Looks | go to … layer | Yes | Yes | No | Default | Round trip | No | Simulator only |
| layers | Looks | go … … layers | Yes | Yes | No | Default | Round trip | No | Simulator only |
| costumeInfo | Looks | costume … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| backdrop | Looks | backdrop … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| size | Looks | size | Yes | Yes | No | Default | Round trip | No | Simulator only |
| soundWait | Sound | play sound … until done | Yes | Yes | No | Default | Round trip | No | Simulator only |
| tone | Sound | start sound … | Yes | Yes | C++ | Default | Round trip | No | One voice on device |
| beep | Sound | play … Hz for … seconds | Yes | Yes | C++ | Default | Round trip | No | 100 to 8000 Hz |
| silence | Sound | stop all sounds | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| effectBy | Sound | change … effect by … | Yes | Yes | C++ | Default | Round trip | No | Pitch only on board |
| soundFx | Sound | set … effect to … | Yes | Yes | C++ | Default | Round trip | No | Pitch only on board |
| resetFx | Sound | clear sound effects | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| volumeBy | Sound | change volume by … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| volumeTo | Sound | set volume to … % | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| volume | Sound | volume | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| start | Events | when ⚑ clicked | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| keyEvent | Events | when … key pressed | Yes | Yes | No | Default | Round trip | No | Simulator only |
| click | Events | when this sprite clicked | Yes | Yes | No | Default | Round trip | No | Simulator only |
| stageClick | Events | when stage clicked | Yes | Yes | No | Default | Round trip | No | Simulator only |
| sceneEvent | Events | when backdrop switches to … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| above | Events | when … > … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| receive | Events | when I receive … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| broadcast | Events | broadcast … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| sendWait | Events | broadcast … and wait | Yes | Yes | No | Default | Round trip | No | Simulator only |
| tick | Events | every frame | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| held | Events | while … held | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| press | Events | when … pressed | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| hit | Events | when … touches … | Yes | Yes | C++ | Default | Round trip | No | One dispatch per participant per frame |
| miss | Events | when … exits … … | Yes | Yes | C++ | Default | Round trip | No | Anchor leaves bounds |
| every | Events | every … frames | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| wait | Control | wait … seconds | Yes | Yes | No | Default | Round trip | No | Simulator only |
| repeat | Control | repeat … | Yes | Yes | C++ | Default | Round trip | No | 1 to 16 |
| forever | Control | forever | Yes | Yes | No | Default | Round trip | No | Simulator only |
| if | Control | if … then | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| branch | Control | if … then | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| waitUntil | Control | wait until … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| until | Control | repeat until … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| stop | Control | stop … | Yes | Yes | No | Default | Round trip | No | Stops scripts |
| cloneStart | Control | when I start as a clone | Yes | Yes | No | Default | Round trip | No | Simulator only |
| clone | Control | create clone of … | Yes | Yes | No | Default | Round trip | No | 16 live clones |
| removeClone | Control | delete this clone | Yes | Yes | No | Default | Round trip | No | Simulator only |
| touching | Sensing | touching … ? | Yes | Yes | No | Default | Round trip | No | Simulator only |
| colour | Sensing | touching colour … ? | Yes | Yes | No | Default | Round trip | No | Previous rendered frame |
| colours | Sensing | colour … is touching … ? | Yes | Yes | No | Default | Round trip | No | Previous rendered frame |
| distance | Sensing | distance to … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| ask | Sensing | ask … and wait | Yes | Yes | No | Default | Round trip | No | Local text entry |
| answer | Sensing | answer | Yes | Yes | No | Default | Round trip | No | Simulator only |
| key | Sensing | key … pressed? | Yes | Yes | No | Default | Round trip | No | Simulator only |
| pressed | Sensing | button … down? | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| mouse | Sensing | mouse down? | Yes | Yes | No | Default | Round trip | No | Simulator only |
| mx | Sensing | mouse x | Yes | Yes | No | Default | Round trip | No | Simulator only |
| my | Sensing | mouse y | Yes | Yes | No | Default | Round trip | No | Simulator only |
| drag | Sensing | set drag mode … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| loud | Sensing | loudness | Yes | Yes | No | Default | Round trip | No | Simulated level |
| timer | Sensing | timer | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| resetTimer | Sensing | reset timer | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| attribute | Sensing | … of … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| current | Sensing | current … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| days | Sensing | days since 2000 | Yes | Yes | No | Default | Round trip | No | Simulator only |
| user | Sensing | username | Yes | Yes | No | Default | Round trip | No | Local nickname |
| plus | Operators | … + … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| minus | Operators | … − … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| times | Operators | … × … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| divide | Operators | … ÷ … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| random | Operators | pick random … to … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| gt | Operators | … > … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| lt | Operators | … < … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| eq | Operators | … = … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| gte | Operators | … ≥ … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| lte | Operators | … ≤ … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| ne | Operators | … ≠ … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| and | Operators | … and … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| or | Operators | … or … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| not | Operators | not … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| join | Operators | join … … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| letter | Operators | letter … of … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| length | Operators | length of … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| contains | Operators | … contains … ? | Yes | Yes | No | Default | Round trip | No | Simulator only |
| mod | Operators | … mod … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| round | Operators | round … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| math | Operators | … of … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| pow | Operators | … ^ … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| min | Operators | min … … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| max | Operators | max … … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| pi | Operators | π | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| text | Operators | text … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| truth | Operators | … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| number | Operators | … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| compare | Operators | … … … | Load | Yes | C++ | Default | Round trip | No | Legacy import |
| variable | Variables | … | Yes | Yes | C++ | Default | Round trip | No | 16 numeric names on board |
| assign | Variables | set … to … | Yes | Yes | C++ | Default | Round trip | No | Numeric values on board |
| increment | Variables | change … by … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| showVar | Variables | show variable … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| hideVar | Variables | hide variable … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| read | Variables | … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| set | Variables | set counter to … | Yes | Yes | C++ | Default | Round trip | No | Bounded float |
| add | Variables | change counter by … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| list | Lists | … | Yes | Yes | No | Default | Round trip | No | 128 items |
| append | Lists | add … to … | Yes | Yes | No | Default | Round trip | No | 128 items |
| delete | Lists | delete … of … | Yes | Yes | No | Default | Round trip | No | 128 items |
| clear | Lists | delete all of … | Yes | Yes | No | Default | Round trip | No | 128 items |
| insert | Lists | insert … at … of … | Yes | Yes | No | Default | Round trip | No | 128 items |
| replace | Lists | replace item … of … with … | Yes | Yes | No | Default | Round trip | No | 128 items |
| item | Lists | item … of … | Yes | Yes | No | Default | Round trip | No | 128 items |
| index | Lists | item # of … in … | Yes | Yes | No | Default | Round trip | No | 128 items |
| count | Lists | length of … | Yes | Yes | No | Default | Round trip | No | 128 items |
| includes | Lists | … contains … ? | Yes | Yes | No | Default | Round trip | No | 128 items |
| showList | Lists | show list … | Yes | Yes | No | Default | Round trip | No | 128 items |
| hideList | Lists | hide list … | Yes | Yes | No | Default | Round trip | No | 128 items |
| define | My Blocks | define … with input | Yes | Yes | C++ | Default | Round trip | No | Depth 8 |
| call | My Blocks | run … with … | Yes | Yes | C++ | Default | Round trip | No | Single numeric input on board |
| argument | My Blocks | input | Yes | Yes | C++ | Default | Round trip | No | One input |
| inputNumber | My Blocks | input as number | Yes | Yes | C++ | Default | Round trip | No | Depth 8 |
| defineSimple | My Blocks | define … | Yes | Yes | C++ | Default | Round trip | No | Depth 8 |
| callSimple | My Blocks | run … | Yes | Yes | C++ | Default | Round trip | No | Depth 8 |
| defineBool | My Blocks | define … with condition | Yes | Yes | C++ | Default | Round trip | No | Depth 8 |
| callBool | My Blocks | run … with condition … | Yes | Yes | C++ | Default | Round trip | No | Depth 8 |
| argumentBool | My Blocks | condition | Yes | Yes | C++ | Default | Round trip | No | Depth 8 |
| toNumber | Operators | number from … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| sameText | Operators | … equals … | Yes | Yes | No | Default | Round trip | No | Simulator only |
| stageInfo | Sensing | … of Stage | Yes | Yes | No | Default | Round trip | No | Simulator only |
| score | Game | change score by … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| life | Game | change lives by … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| hud | Game | score and lives … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| end | Game | end game | Yes | Yes | C++ | Default | Round trip | No | See budgets |
| led | Board | set RGB light to … | Yes | Yes | C++ | Default | Round trip | No | See budgets |
