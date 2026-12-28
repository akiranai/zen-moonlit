# Moonlit for Zen Browser

Zen's own frame as dark glass, with a quiet northern light behind the tabs. Websites are not changed.

![Zen Browser with the Moonlit skin: a dark tab strip with a northern light behind the tabs, next to a web page](docs/screenshot.webp)

![The same window with nothing open: the northern light fills it](docs/empty.webp)

## Install

Close Zen first, then:

```bash
git clone https://github.com/akiranai/zen-moonlit
cd zen-moonlit
./install.sh
```

Keep the folder where it is. The script changes your Zen profile and saves what it replaces:
[what exactly](docs/DETAILS.md#install).

**Update:** `git pull`, then restart Zen. After the version with the painted lake, run `./install.sh` once more.<br>
**Remove:** close Zen, then `./uninstall.sh`.

For Linux. The glass needs a desktop that blurs see-through windows, such as Hyprland; without one the
frame is simply dark.

## More

[Options, limits and what is inside](docs/DETAILS.md) · made to go with [Selene](https://github.com/akiranai/Selene) · [MIT](LICENSE)
