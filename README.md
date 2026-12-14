# GRAVITY FLIP — Neon Arcade Runner

GRAVITY FLIP is a fast-paced, one-button endless arcade runner built with HTML5 Canvas, CSS, and vanilla JavaScript. Flip gravity to avoid obstacles, collect coins, beat your personal best, and unlock skins.

## Features

- Endless gravity-flipping arcade gameplay
- Keyboard, mouse, and touch controls
- Distance, best-score, and coin tracking
- Unlockable and equippable skins
- Sound effects and saved preferences/progress using browser `localStorage`
- Optional CrazyGames HTML5 SDK integration

## Play

The game is made from static web files and uses native JavaScript ES modules. Serve the project folder over HTTP/HTTPS; opening `index.html` directly with `file://` may prevent modules from loading.

### Run locally

**Python**

```bash
cd gravity-flip
python -m http.server 8080
```

Then open <http://localhost:8080>.

**VS Code**

Open the project folder and launch `index.html` with the Live Server extension.

## Controls

| Platform | Control |
|---|---|
| Desktop | `SPACE` or left mouse click |
| Mobile / tablet | Tap the game screen |

## Project structure

```text
gravity-flip/
├── index.html
├── style.css
├── README.md
├── LICENSE
├── .gitignore
└── js/
    ├── ads.js
    ├── audio.js
    ├── game.js
    ├── input.js
    ├── main.js
    ├── obstacles.js
    ├── particles.js
    ├── player.js
    ├── progression.js
    └── storage.js
```

## GitHub Pages

This is a static HTML/CSS/JavaScript project, so it can be hosted with GitHub Pages:

1. Push the project files to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select your main branch and the `/ (root)` folder, then save.
5. Wait for GitHub Pages to publish the site, then open the URL it provides.

Keep `index.html` at the repository root (or select the folder that contains it).

## Optional CrazyGames SDK integration

The project includes an optional CrazyGames SDK integration in `js/ads.js`. The SDK script is commented out in `index.html` by default. Only enable it when preparing a CrazyGames submission and follow the platform's current developer instructions.

## Browser storage

The game uses browser `localStorage` for locally saved game data. Scores, coins, and settings are stored in the browser profile on the device; they are not automatically synced between devices.

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE).
