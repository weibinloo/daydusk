# dayDusk

A free Mac app that shows how much of your working day is left, as a sky that moves from dawn to nightfall.

- **Menu bar:** the time left, and a panel to finish earlier or later, or take a break.
- **Desktop widgets:** Time Left and Percent Done, in three sizes.
- **Live Activity:** a larger countdown before you finish (macOS 27.3 or later).
- **Every day has its own hours.** Breaks are taken out, and shifts may run past midnight.

It needs macOS 26 and an Apple silicon Mac.

**[Get it from the website](https://weibinloo.github.io/daydusk/)**, which shows how to open it the first time.

## Opening it the first time

Apple only checks apps from developers who pay $99 a year. dayDusk is free, so Apple hasn't checked it, and macOS stops it once:

1. Open dayDusk, then press **Done**.
2. In System Settings, open **Privacy & Security**, scroll down and press **Open Anyway**.

You can check the download first. Its SHA-256 is on the website and must match `shasum -a 256 dayDusk.zip`.

## Privacy

dayDusk keeps your hours in one file on your Mac: `~/Library/Application Support/dayFall/dayFall.json`. There is no account and no tracking. It goes online once a day to look for a new version. You can switch that off in Settings, under General.

## Questions and problems

[Tell me here](https://github.com/weibinloo/daydusk/issues). Say which macOS you have and what you saw.

What changed in each version is in [CHANGELOG.md](CHANGELOG.md).

## Licence

Free to use, all rights reserved: see [LICENSE](LICENSE). dayDusk includes [Sparkle](https://sparkle-project.org), which installs updates and has [its own licence](Sparkle-LICENSE.txt).
