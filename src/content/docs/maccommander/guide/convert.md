---
title: Convert
description: Convert images, audio, video, documents, archives and BIN/CUE disc images from the MacCommander context menu, and which formats need ffmpeg.
sidebar:
  order: 6
---

Right-click one or more files and choose **Convert** to turn them into another format. The result lands next to the original; nothing is overwritten.

## What converts into what

| From | To |
|---|---|
| **Images:** HEIC, HEIF, JPEG, PNG, TIFF, GIF, BMP, WebP, AVIF | JPEG, PNG, HEIC, TIFF |
| **Audio:** WAV, AIFF, M4A, MP3, CAF, FLAC, AAC | M4A (AAC), WAV, AIFF, MP3\*, FLAC\* |
| **Video:** MOV, MP4, M4V | MP4 (H.264), MOV (HEVC) |
| **Video:** MKV, AVI, WebM, WMV, FLV | MP4\* |
| **Documents:** DOCX, DOC, RTF, ODT, HTML, TXT | DOCX, RTF, TXT, HTML, PDF (simple layout) |
| **Archives:** ZIP, TAR, TGZ / TAR.GZ, TBZ / TAR.BZ2, TXZ / TAR.XZ, 7z, RAR | ZIP, TAR.GZ, 7-Zip |
| **Disc images:** CUE, or a BIN with a CUE of the same name next to it | ISO |

\* needs [ffmpeg](#ffmpeg).

With several files selected, the menu offers the formats all of them can be converted to. A file's own format isn't offered for it.

There is no Convert item for folders, inside archives or on a disconnected share.

## Where the result goes

- The new file is written next to the original, with the new extension: `IMG_0042.heic` becomes `IMG_0042.jpg`.
- If that name is taken, it gets a number: `IMG_0042 2.jpg`.
- The original is never changed.
- When the conversion is done, the new files are selected.
- ⌘Z (**Undo Convert**) moves the results to the Trash.

A conversion shows up in the [operations strip](/maccommander/guide/file-operations/#operations-strip). With several files, one failing file doesn't stop the others; the failures are listed at the end. Stopping keeps the files that were already finished.

## Notes per format

- **JPEG** is written at quality 85.
- **M4A** is AAC at 256 kbit/s where possible.
- **WAV and AIFF** are 16-bit PCM.
- **PDF (simple layout)** puts the text on pages with 2 cm margins. Floating images, headers, footers and columns are lost. Use it for a quick PDF, not for layout work.
- **Archives** are unpacked and packed again. A password-protected source asks for its password; the new archive is not encrypted.
- **ISO** holds the first data track of a BIN/CUE image. If the image also has audio tracks, MacCommander says how many will be left out before it starts. Sectors it can't read are filled with zeros, and the result says how many.

## ffmpeg

MP3, FLAC and MKV, AVI, WebM, WMV or FLV to MP4 need ffmpeg, which MacCommander doesn't ship. Install it with [Homebrew](https://brew.sh):

```bash
brew install ffmpeg
```

MacCommander looks for it in `/opt/homebrew/bin/ffmpeg` and `/usr/local/bin/ffmpeg`. It notices a fresh install within a minute, without a restart.

When ffmpeg is missing, the Convert menu shows a hint, **More formats need ffmpeg (brew install ffmpeg)**, in place of those formats. If ffmpeg is installed but doesn't start, the hint says **ffmpeg is installed but doesn't start (brew reinstall ffmpeg)**.

For MP4, MacCommander keeps the video and audio as they are when they already fit into MP4, so most files convert in seconds without losing quality. Otherwise the video is re-encoded to H.264 and the audio to AAC. Subtitles are dropped.
