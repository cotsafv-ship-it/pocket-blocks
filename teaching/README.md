# Teaching Byteblox

## 01 · Star Catcher

Start with the [trainer PDF](star-catcher/Star-Catcher.pdf) for a 35-minute session in pairs. Print four A4 pages or project the block diagrams. [Open Byteblox](https://byteblox.netlify.app) and choose **Projects → Import project** to demonstrate [the worked game](star-catcher/star-catcher.pocket). Use the raw download option in GitHub to save the .pocket file. Pupils build from **New → Blank project**.

This version lines up the first star with the ship for a predictable first catch. The built-in demo starts it to the left. The optional final two stacks use A and B for dashes.

### Updating the guide

Edit [guide.md](star-catcher/guide.md). Each lesson page begins with a numbered heading, time range and title. Inside a blocks fence, use one category and block per line separated by a vertical bar. Brackets mark editable fields. The two quotes on each page provide classroom prompts. Keep the worked game and tests in sync.

Run these commands from the repository root with Python 3 and Node 22.18 or later.

```sh
python3 -m pip install reportlab==4.4.3
python3 teaching/star-catcher/render.py
node --test tests/limits.test.mjs
```

Review the rendered pages and commit the PDF with its source. CI compares the rendered pages with the committed PDF and runs the game in the browser and simulator. Do not include pupil data.
