# Harnais vidéo

[Version française](README.md)

A Claude Code plugin that makes motion videos from 5 seconds to 6 minutes long. Your Claude subscription is the only one you need. (*Harnais* is French for "harness".)

[![The demo film: rulers lock in the word "film", then fall away; the word starts dancing on the only ruler left, the one that protects it](docs/demo/harnais-video.en.gif)](docs/demo/harnais-video.en.mp4)

*This film was made with the harness, from a brief. [Watch it with sound](docs/demo/harnais-video.en.mp4).*

Claude is the director: it chooses the story, the drawing, the rhythm, the music and its own tools. The harness does not tell it how to make a good film. It holds on to what protects you: your brief, your brand guidelines, the truth, legibility, audio standards, and your final approval.

> **Language.** The plugin was built in French. Its instructions, reports, command names and messages are in French, and so is the [user guide](docs/guide-client.md). One film has been made from a brief in English: nothing was left in French on screen, and the reviewer answers in the language of your brief. Everything else you will read, including reports, stays in French. The synthetic voice option speaks French only.

> Since version 0.8.0, free mode has replaced the old workflow with its imposed scenes. A film made with version 0.7 or earlier can no longer be rendered with this one. See the [changelog](CHANGELOG.md) (in French).

## Before you install

| Tool | Mac | Windows |
|---|---|---|
| Claude Code | Claude subscription | Claude subscription |
| Node.js 22 or later | `brew install node` | `winget install OpenJS.NodeJS.LTS` |
| ffmpeg | `brew install ffmpeg` | `winget install Gyan.FFmpeg` |
| Git | included with macOS | `winget install Git.Git` |

## Install

In Claude Code:

```
/plugin marketplace add JackInTheMox/harnais-video
/plugin install harnais-video@harnais-video
/harnais-video:installer
```

The last command installs the harness dependencies in `~/.harnais-video/` (nothing global), then makes and checks a 5-second welcome film. If it passes, the base works on your machine.

To update: `/plugin marketplace update harnais-video`, then `/harnais-video:installer`.

## Commands

| Command | What it does |
|---|---|
| `/harnais-video:installer` | Installs or repairs the base, makes the welcome film |
| `/harnais-video:nouveau-film <name>` | Creates a film folder (16:9, 9:16 or 1:1) |
| `/harnais-video:ebauches <subject>` | Optional: three silent sketches of about 8 seconds, to find the story before the film |
| `/harnais-video:porte <brief\|film> <ok\|refus> [reason]` | Records your decision (`refus` means "rejected") |
| `/harnais-video:option <lister\|ajouter\|retirer> [name]` | Lists, adds or removes options |

The other skills load on their own: `production` (the workflow), `mise-en-scene` and `style-visuel` (two libraries Claude can draw on for ways to tell a story and ways to draw it), `briques` (building blocks), `relecture-a-froid` (cold review), `affiner` (improving a finished film, by first looking for what holds the whole film back), `voix-script` (voice script), `sous-titres` (subtitles).

## How it works

| Step | Who decides |
|---|---|
| 1. The brief | You |
| 2. The film | Claude, freely |
| 3. The check and the cold review | A program, then an agent that has seen none of the work |
| 4. The viewing | You |

```
my-film/
├─ brief.md       your request, in seven blocks
├─ sources/       documents and images the film may use
├─ film.json      format, duration, brand guidelines, intended passages
├─ atelier/       Claude's work, done its own way
├─ film.mp4       the film
├─ journal.md     status, decisions, how to remake the film
├─ reports/       one report per check or review
├─ logs/          event log, without any film content
└─ livraison/     MP4, poster, contact sheet, last check, .srt subtitles
```

### What is checked

The check starts by itself whenever `film.mp4` changes after a command, whatever tool made it.

| Topic | Blocks | Advises |
|---|---|---|
| Format and duration | Dimensions, frame rate, film outside 5 s to 6 min | Duration far from the request |
| Image | Unplanned black image, more than 5 s frozen | More than 2 s frozen |
| Flashes | A large area flashing more than three times per second (WCAG accessibility standard, red flashes not included) | |
| Brand guidelines, if provided | Off-brand hue over 0.5% of the image or more | Trace of an off-brand color, off-brand font named in the code |
| Sound | Missing track, loudness or peak out of range despite automatic correction | More than 2 s of silence |
| Cold review | Claim missing from the sources, wrong or missing content, rejected element, unreadable text | Too much to read at once, style that gets in the way of the message, composition, clarity |

The cold review runs in a new Claude Code session, which receives neither your messages nor your memory. It counts toward your subscription. If the `claude` command cannot be found, a subagent takes its place and Claude tells you so.

Each check also reports, for information:

- **Image and sound:** which strong visual gestures land without any sound.
- **Tension:** the film's tension curve, in image and sound. If the film tells of a change, the report compares before and after, and the reviewer says whether they can sense it without reading the text.
- **Eye path:** a simulation of where the film makes the eye run and where it lets it rest. This is never a score: a scattered gaze can serve tension, a settled one can serve calm.

A film with several parts is split into chapters and transitions. Each part gets its own improvement loop, then the whole film gets one.

The reviewer also gets a rhythm image: one tile per second, with whatever moved in color and the rest in gray. It only leads to advice.

Each check also produces a phone-sized view of the film. Claude must open it and enlarge anything hard to read, before the review.

Loudness and peak are corrected automatically, without re-encoding the image. An intended black, frozen or silent passage is declared in `film.json`, with its reason.

**What is not checked:** beauty, music and movement. No check listens to the film or watches it move. That is what the viewing is for. Fonts are looked up in the code, not read from the image.

### Improving a finished film

If you like the film but it could be better, Claude first makes sure the story is understood. If it is not, the story needs work, not the polish. Then it looks for what limits the whole film most, fixes that one cause, and shows you before and after without saying which is which. You choose. The loop stops as soon as you prefer the old version or see no difference. No version is lost.

### Why this choice

On three topics, the person who commissioned the films compared, blind, a film made freely with existing films, one of them made with the old harness. They preferred the free film all three times. A fourth film, free but with their brand guidelines imposed, pleased them just as much. This is thin evidence: one person only, and the old harness was involved in only one topic.

## Options

The base is enough for a film without a voice. Everything else is added one option at a time.

| Option | What it is for | Installs | Status |
|---|---|---|---|
| `voix-synthese` | Narrated explainers, in French | Kokoro in an isolated Python environment, a Whisper model; about 1 GB; requires Python 3 | Available |
| `sous-titres` | Films watched without sound, social media, accessibility | Nothing more; requires `voix-synthese` | Available |
| Voice cloning | Having a real person speak, with their written consent | — | To come |
| Model-generated music | Realistic music | — | To come |
| Realistic 3D | Scenes rendered in Blender | — | To come |

```
/harnais-video:option ajouter voix-synthese
```

The option is installed in `~/.harnais-video/options/`, verified, then tested on a sentence. With a voice, three checks are added: each line says its text correctly, none runs over, and the voice stands at least 10 LU above the rest of the sound.

With `sous-titres`, the text of the lines is cut into short blocks timed to the voice. It comes out as an `.srt` file, and as data that Claude draws in the film. The check verifies that the text matches what is said and reads at 20 characters per second or less.

## What is installed, and where

| Location | Contents |
|---|---|
| The plugin | Skills, hooks, checks and scripts. Updated with the plugin. |
| `~/.harnais-video/deps/` | HyperFrames, Tone.js and GSAP, at pinned versions. |
| `~/.harnais-video/options/` | The options you added, each in its own folder. |
| `~/.harnais-video/profil.json` | Base version, active options. |
| `~/.harnais-video/bienvenue/` | The welcome film rendered on your machine. |

HyperFrames (image) and Tone.js (sound) are provided building blocks, not requirements. They run on Mac and Windows. HyperFrames is launched without telemetry or automatic updates.

## Developing the harness

```bash
claude --plugin-dir .
```

```bash
node --test "tests/*.test.mjs"
```

```bash
node lib/bienvenue.mjs
```

All scripts are in Node, with no shell or Python, so they run the same way on Mac and Windows. Hooks are declared as `command` + `args`, without a shell.

The differences between this version and the original specification are in [docs/ecarts-spec.md](docs/ecarts-spec.md) (in French).

## Component licenses

HyperFrames: Apache-2.0. Tone.js: MIT. Kokoro: Apache-2.0. Whisper: MIT. GSAP: free standard license (you may not build a visual animation tool that competes with Webflow; use in a film is free). Outfit font: SIL Open Font License 1.1.
