# Changelog — VidBase

All notable changes will be documented here. Entries are ordered newest first; each entry is dated (with `HH:MM` when known) and tagged with a [Conventional Commits](https://www.conventionalcommits.org/) prefix. Release entries carry a "What's new" body; the technical changes that landed in the release appear as individual entries above the release marker. Commit SHAs are noted at the end of the entry where known. History before 2026-10-13 is in `git log`.

**Update rule:** add an entry after every medium-to-big change. Multiple small changes that accumulate into a medium change get a single combined entry. Tiny isolated tweaks (typo fixes, single-line lint cleanups) don't need their own entry. If in doubt, write the entry — the changelog is the most accurate "what's actually shipped" record.

<!-- Template — copy and paste at the top under the first `---`:

## YYYY-MM-DD HH:MM — type(scope): one-line summary

Body paragraph describing the change. Reference files with [path](path) links. Explain the *why* alongside the *what* — surprising constraints, race-conditions, references to the gotcha that prompted the change. Multiple entries from the same commit share the timestamp + SHA.

`<short-sha>`

Conventional Commits types in use: `feat`, `fix`, `refactor`, `perf`, `build`, `ci`, `docs`, `test`, `chore`.

Release entries use this shape instead:

## YYYY-MM-DD — release(X.Y.Z): one-line release headline

What's new in X.Y.Z

- Bullet 1 — user-facing language, no implementation detail.
- Bullet 2.

If commit/time are unknown (old entries, manual notes, not committed yet), just omit them and use `## YYYY-MM-DD — type(scope): summary` with no SHA line.
-->

---

## 2026-11-26 17:57 — feat!: remove Movie Mode

VidBase is now a video library only. Movie Mode (the Excel-backed movie catalog with TMDb lookups) is gone: its main-process code in `src/main/MovieMode/` (Excel reader and writer, folder matching, TMDb, two test files), its preload API, its list, card and detail views, `utils/movieList.ts`, `shared/types/movie.ts`, the `format-actors.js` script, the "replace `Archivio.xlsx`?" popup and the loading of the TMDb key from `.env`. Code that only existed for it went too: the sidebar's duration and size sliders and text filters, `FilterSection`'s text-input mode, and `ClickableFilterValues` / `ClickableSingleValue`. The dependencies `xlsx`, `exceljs` and `dotenv` are removed, and with them `chokidar` and `core-util-is`, which nothing used. The start screen, renamed [StartScreen.tsx](src/renderer/src/components/StartScreen.tsx), keeps the folder picker and the recent folders without the Videos / Movies choice, and [App.tsx](src/renderer/src/App.tsx) opens the library view directly. The recent folders in `localStorage` keep their shape, including `mode: 'videos'`, because older builds only read entries that have it; entries that Movie Mode saved are left out when the list is read ([recentFolders.ts](src/renderer/src/utils/recentFolders.ts), tested). Users' `Archivio.xlsx` files and movie folders are not touched: the app no longer reads them. README and CLAUDE.md no longer describe Movie Mode, SheetJS or the TMDb key. Checked: typecheck, lint, 79 tests (the 10 removed were Movie Mode's), a production build, and the start screen on screen at its normal size and at 800×600.

## 2026-11-26 17:30 — feat(videos): show how many videos a filter holds when hovering its name

On a video's page, hovering a category, model, channel or production name now shows how many videos its tab holds ("12 videos"), before you click it. [VideoModeView.tsx](src/renderer/src/components/VideoMode/VideoModeView.tsx) counts with `filterVideosByTags`, the same filter the tab applies, so the number and the tab always agree; it counts the whole library, including the video on screen and its photos. The count is an optional prop of the shared `ClickableValue` in [ClickableValues.tsx](src/renderer/src/components/ClickableValues.tsx), so Movie Mode, which passes none, is unchanged. The tooltip shows at once (a `title` attribute waits about a second) and is positioned against the window (`position: fixed`), because the detail page scrolls and would clip one placed inside it. Not yet checked on screen.

## 2026-11-07 11:07 — feat(videos): a tag save keeps nothing in the file but the tags

A save in [updateTags.ts](src/main/VideoMode/metadata/updateTags.ts) now deletes every metadata field (`-all=`) before it writes `dc:subject`. Besides the old tag copies, that removes titles, artist, genre, descriptions, copyright, dates, GPS, camera EXIF, encoder names, chapter names, edit history, and Windows' own XMP copy of a photo's tags (`XMP-microsoft:LastKeywordXMP`), which the old list of copies missed, so it went stale after every save. It also deletes the names of a video's tracks (`-Name=`), which `-all=` doesn't reach and which often hold a download's release name (31 files in the library had them). What a picture needs to look the same stays (`KEEP_ARGS`): the colour profile, the JFIF header, the Adobe segment (how a JPEG's colours are encoded), a PNG's gAMA and sRGB chunks, and the EXIF orientation of photos taken sideways. ExifTool leaves a PNG's cHRM and cICP chunks and a video's structure (tracks, codecs, duration, rotation) alone, and VidBase reads nothing from a file but its tags, size and duration. Two ExifTool details shape the arguments: single PNG chunks can't be kept out of `-all=`, so gAMA, sRGB and the orientation are copied back with `-tagsFromFile @`; and the `--` exclusions must come before `-tagsFromFile`, because after it they mean "don't copy" and the colour profile is deleted (found when a write with no tags of its own, where exiftool-vendored adds a `-FileName<FileName` copy, lost a photo's Display P3 profile). `-all=` is the first key of the tags object, so it comes before `dc:subject`. The old field list and its MWG note are gone: `-all=` covers them. [updateTags.test.ts](src/main/VideoMode/metadata/__tests__/updateTags.test.ts) now also gives each format a title, a copyright and the Windows copy (the JPG a camera and GPS too), and a colour profile, an orientation, and PNG gamma and sRGB, and the clips a track name: the save must delete the first group and leave the second as it was; the previous save fails it in all four formats. Checked outside the app, with the app's ExifTool settings, on a JPEG with an Adobe segment and a Display P3 profile and a PNG with iCCP, cHRM, cICP, gAMA and sRGB: the same pixels (FFmpeg hashes) before and after. Checked in the running app (1.0.66) on 2026-11-08: after a tag edit, the video held only its tags, equal to `library.json`.

## 2026-11-05 — feat(videos): tags are kept only in XMP

VidBase wrote every save into six fields (XPKeywords, Keywords, Subject, Category, Description, Comment), which ExifTool spreads over up to 15 places depending on the format, with each tag twice in XMP `dc:subject` (MWG's Keywords lands there too). [updateTags.ts](src/main/VideoMode/metadata/updateTags.ts) now writes only `dc:subject`, one item per tag with `fav` as an item, and each save deletes the copies older versions left: XPKeywords, the XMP-pdf and IPTC Keywords, the ItemList, XMP-photoshop, IPTC and Microsoft Category (Microsoft is where Windows Explorer keeps an MP4's tags), and the Description and Comment fields. They are deleted group by group because ExifTool runs with MWG on, where a bare `Keywords` or `Description` includes `dc:subject`: deleting those removed the new tags too, in every format tested. A new file's tags are read by [tagsFromMetadata](src/main/VideoMode/metadata/scanner.ts), which replaces the block both scans repeated: `Subject` first, each item one tag (so a comma can be part of a value), without the old duplicates; a file with no `Subject` (tagged elsewhere or never saved by VidBase) is read from the old fields as before. Entries already in `library.json` are not read from their files, so nothing changes for them until they are saved; files convert as they are saved, with no migration run. Older builds still read the new files, through `Keywords`. Windows Explorer no longer shows the tags of a file saved from VidBase. Tests in [scanner.test.ts](src/main/VideoMode/metadata/__tests__/scanner.test.ts) and [updateTags.test.ts](src/main/VideoMode/metadata/__tests__/updateTags.test.ts), the latter with the real ExifTool on MP4, MOV, JPG and PNG (MOV and M4V were also checked by hand); checked in the app on test files: a file saved by the old version scans with its tags once, a save from the video page leaves only `dc:subject`, and a library rebuilt from the files gets the tags back.

## 2026-10-22 16:01 — build(deps): exiftool-vendored 39, and the unused EditModal removed

exiftool-vendored 34.3 had an argument-injection advisory (a newline in a tag name or path could add ExifTool arguments, as ExifTool reads them one per line; fixed in 35.19), so it is now 39.0.1, with ExifTool 13.59. None of the breaking changes from 35 to 39 touch how VidBase uses it (one shared instance, `read`, `write` with `-overwrite_original`, `end` on quit): 36 needs Node 22, which Electron 39 has, and 39 only accepts `useMWG` in the constructor, which VidBase does not set. Since 37, malformed UTF-8 in a tag reads as `�` instead of `?`. Checked in the app: tags and the favourite saved from the video page are in the file's Keywords, Subject, Category, Description and Comment, a library rebuilt from the files gets them back, and no ExifTool process is left after quitting; 34.3 writes the same fields. `EditModal.tsx` was not used anywhere any more and is removed.

`5620a3b`

## 2026-10-22 15:40 — feat(videos): find duplicate videos and photos

A **⧉ Duplicates** tab (with a count when there are any) lists the files that are probably copies of each other: the same kind, the same size in bytes and, for videos, the same duration to the second ([findDuplicateGroups](src/renderer/src/utils/videoList.ts)). Groups are headed with the number of copies, the size and the duration, biggest first, and each card shows the folder it is in, so the copy to delete can be picked; the video page's ‹ › go through all of them. Files are not compared byte by byte, so two different files with exactly the same size (and duration) would be listed too. The sidebar, search and sort are hidden in this view. Video Mode only. Tests in [videoList.test.ts](src/renderer/src/utils/__tests__/videoList.test.ts); checked in the app with a copy in a subfolder.

`a49ce45`

## 2026-10-22 15:40 — feat(videos): saved searches

**🔖 Save search**, at the end of the search row, saves the list on screen under a name: Library or Favourited, its filters (inside a value tab, with the tab's value), its search and its sort. Saved searches are 🔖 tabs at the start of the value-tab row: clicking one shows its list, its tab is highlighted while the list on screen is still the one it gives, and × (after a confirmation) deletes it; saving under a name already used replaces that one. They are stored per library, in `library.json` as an optional `savedViews` (libraries without it load as before), through `library:saveViews` and [saveSavedViews](src/main/VideoMode/metadata/library.ts); `saveLibrary` carries them over on every save, as they do not come from the files. A VidBase build older than this one drops them the next time it saves the library. Video Mode only. Tests in [library.test.ts](src/main/VideoMode/metadata/__tests__/library.test.ts) and [videoList.test.ts](src/renderer/src/utils/__tests__/videoList.test.ts) (`sameFilters`, `addTabValue`); checked in the app: saving inside a search, the highlight, applying it, after a restart, deleting it.

`a49ce45`

## 2026-10-22 15:40 — feat(videos): choose a video's thumbnail frame

The video page has a **🖼 Choose thumbnail** button: a slider over the video's length previews the frame at that point (`video:previewFrame`, a 640px JPEG made by FFmpeg in the temp folder and sent as a data URL), and **Use this frame** makes it the thumbnail ([thumbnailFrame.ts](src/main/VideoMode/metadata/thumbnailFrame.ts), `video:setThumbnail`). The frame is written next to the old thumbnail and renamed over it, so a failed extraction keeps the old one. Chromium keeps images in memory by URL, so the same `.thumbnails/<name>.jpg` kept showing the old picture: the entry now gets a `thumbnailVersion` (optional in `library.json`), which [mediaUrl](src/renderer/src/utils/mediaUrl.ts) adds to the image URL as `?v=`, and the `media://` handler in [index.ts](src/main/index.ts) drops the query. `mediaUrl` also URL-encodes each part of the path, so a `?` or `#` in a file name is not read as the start of the query. Tests in [thumbnailFrame.test.ts](src/main/VideoMode/metadata/__tests__/thumbnailFrame.test.ts) (with the real FFmpeg); checked in the app: the preview, the thumbnail file replaced, and the new image on the page and on the card.

`a49ce45`

## 2026-10-22 15:40 — feat(videos): add the selected videos to the session collection

With videos or photos selected, **📌 Add N to session**, next to **Edit N Selected**, adds them all to the session collection and clears the selection. Checked in the app.

`a49ce45`

## 2026-10-22 15:40 — fix(security): a maintained SheetJS for Excel files, and web security back on

The `xlsx` package on npm stopped at 0.18.5, which has two unfixed advisories (prototype pollution and a regular-expression denial of service, both triggered by opening a crafted spreadsheet); SheetJS publishes the fixed versions only on its own CDN, so `package.json` now installs 0.20.3 from `cdn.sheetjs.com`. Its ES module build does not load Node's `fs` by itself, so [movieParser.ts](src/main/MovieMode/metadata/movieParser.ts) passes it with `XLSX.set_fs`. The window also ran with `webSecurity: false`, which turns off the same-origin policy for the page; it is on again ([index.ts](src/main/index.ts)), as every local image and video already reaches the page through the `media://` protocol. The sandbox stays off: the preload bundle needs Node. Checked in the app: thumbnails and photos load, and Movie Mode reads its Excel file.

`a49ce45`

## 2026-10-22 15:06 — fix(library): a library keeps working where its drive is mounted somewhere else

`library.json` stored only absolute paths, so the same drive opened at another mount point (Windows `E:\` vs Linux `/run/media/...`, another computer, a VeraCrypt drive letter) matched none of its entries: `cleanupOrphans` saw every file as missing, dropped every entry and moved every thumbnail to the trash, and the scan rebuilt the library (tags survive, as they are in the files; ids, thumbnails and unused categories did not). Each entry is now also stored with `relativePath` and `relativeThumbnailPath`, relative to the library folder with `/` separators ([libraryPaths.ts](src/main/VideoMode/metadata/libraryPaths.ts)); `loadLibrary` makes them absolute for where the folder is now. The absolute `filePath` and `thumbnailPath` are still written, so older VidBase builds still work on the computer that last saved the library. A library without relative paths yet keeps its absolute paths when they are inside the folder; when they come from elsewhere, the folder they started from is found by looking for a few of its files under the open folder, and every entry is moved under it; the next save writes the relative paths. [merge-libraries.js](src/scripts/merge-libraries.js) drops the relative paths, which would be wrong in a merged library. Tests in [libraryPaths.test.ts](src/main/VideoMode/metadata/__tests__/libraryPaths.test.ts); checked in the app: a scanned folder moved to another place, and a library saved with `E:\Videos` paths, open with the same ids, untouched thumbnails and nothing trashed.

`55a81e6`

## 2026-10-22 15:06 — feat: recent folders on the start screen, and a clear message when a folder is not available

The start screen lists the last library folders opened (up to 8, kept in localStorage by [recentFolders.ts](src/renderer/src/utils/recentFolders.ts)), with their mode; one click opens one without the folder dialog, through a new `folder:use` IPC that does what picking it does (sets the folder used to delete files, starts the drive keep-alive). A folder that is not there (drive disconnected, VeraCrypt vault not mounted) is shown as not available, and clicking it again checks again; × removes one. When a folder fails to load because it is not there, both modes now say so instead of the generic error. The start screen also shows the app's version. Checked in the app: the list after a restart, opening without the dialog, deleting a video afterwards, and a missing folder.

`55a81e6`

## 2026-10-22 15:06 — feat(videos): previous / next and keyboard shortcuts on the video page

The video page shows its place in the list it was opened from (Home, Library, Favourited, Session or a value tab, with its filters and search) with ‹ › buttons, and has keyboard shortcuts: ← → previous / next, F favourite, P session, R rename, Esc back (ignored while typing in a field). Each video gets a fresh page (`key` on its id), so a rename in progress or a half-typed tag does not carry over; a rename keeps the id, so it keeps the page. Checked in the app.

`55a81e6`

## 2026-10-22 15:06 — build: every build gets its own version

Builds were all "1.0.0", so installing a newer `.deb` needed `apt install --reinstall`. The `build:*` scripts now package through [scripts/package.mjs](scripts/package.mjs), which passes electron-builder the major.minor of `package.json` with the number of git commits as the third number (e.g. 1.0.60), for the app, the `.deb` and the installer; without git it uses `package.json`'s version.

`55a81e6`

## 2026-10-22 14:51 — fix(videos): renaming no longer drops tag edits that are not saved yet

The detail page's tag editor started over from the saved tags in an effect that ran on any change of the `video` it shows, and a rename replaces that object, so tags added but not saved yet disappeared when the file was renamed. [VideoDetailView](src/renderer/src/components/VideoMode/VideoDetailView.tsx) now compares the saved tags and favourite during render (React's pattern for state that follows a prop) and starts over only when those change: after a save, after the "fav" shortcut, or when another video is shown. Checked in the app: an unsaved tag stays through a rename and is saved afterwards, "fav" still turns the star on without leaving a tag, and another video shows its own tags.

`3c4eb76`

## 2026-10-22 14:45 — feat(videos): rename videos and photos from the detail page

A ✏️ next to the name on the detail page turns it into a field with the file's real name; the extension stays as it is and is shown next to the field. Enter or **Rename** renames, Escape or **Cancel** goes back. [rename.ts](src/main/VideoMode/metadata/rename.ts) (`video:rename` IPC) renames the file, its thumbnail (when no other thumbnail has the new name; otherwise the entry keeps the old one) and its `library.json` entry, which keeps its id, so the session collection, Home and the selection keep it, and the next scan matches it by its new path. A name is refused when it is empty, ends with a dot or a space, contains a character Windows does not allow (`< > : " / \ | ? *`, control characters) or a Windows device name (CON, NUL, COM1...), or is longer than 255 bytes, so a drive renamed on Linux keeps working on Windows; and when another file already has that name (`fs.rename` would silently replace it on Linux; a case-only rename is allowed only when the target is the same file). If `library.json` cannot be saved, the file and thumbnail are renamed back. Not in Movie Mode: folder names link movies to their Excel rows. Tests in [rename.test.ts](src/main/VideoMode/metadata/__tests__/rename.test.ts); checked in the app on a video (still in the session afterwards) and a photo, with an invalid name and a name already taken.

`cc8b6e2`

## 2026-10-22 14:26 — feat(videos): a session collection, "Show in folder", and value tabs on their own row

A 📌 on every video and photo card, and on the detail page next to the ★, saves it to the **session collection**, shown by the new **📌 Session** tab next to ★ Favourited (with a count) and filterable like the favourites. It is held in memory only ([VideoModeView](src/renderer/src/components/VideoMode/VideoModeView.tsx)), so it is empty every time VidBase starts. The detail page has a **📁 Show in folder** button that opens the file manager on the file's folder with the file selected (Electron's `shell.showItemInFolder`, through a new `video:showInFolder` IPC; the selection depends on the file manager, Nautilus does it). The closable value tabs (Model: X, Genres: Drama, ...) moved from the navigation row to a row of their own under it, in both modes ([AppHeader](src/renderer/src/components/AppHeader.tsx) `tabsRow`). Checked in the app: adding and removing from cards and the detail page, the count, the session emptying on restart, the folder opened for the right file, and the tabs on the second row in Video and Movie Mode.

`57a87bc`

## 2026-10-13 12:29 — fix(drive): the keep-alive actually reaches the drive

[driveKeepAlive.ts](src/main/driveKeepAlive.ts) stat-ed the open folder every 30s to keep an external drive from spinning down, but a stat of a folder in use is answered from the OS cache: measured with `/proc/self/io`, 20 pings sent 0 bytes to the disk, so the drive's idle timer never reset and it still spun down, and the next access hung while it spun up. Each ping now writes the time to a small hidden file, `.vidbase-keepalive`, in the open folder and flushes it with fsync, which always reaches the drive (4 KB per ping). The file is removed when the app quits or another folder is opened; the Video and Movie Mode scans ignore it (they only look at media and Excel files). Tests in [driveKeepAlive.test.ts](src/main/__tests__/driveKeepAlive.test.ts); checked in the app: the file appears after the first ping, is not listed nor added to `library.json`, and is gone after quitting.

`0bfc834`

## 2026-10-13 12:19 — feat(renderer): clicking a value opens it as a tab, and Home can be reshuffled

Clicking a value in a video's or a movie's details (Category, Model, Channel, Production; Director, Year, Language, Actors, Genres, Type) used to set it as the only filter and go back to the list, which on Video Mode's Home view showed nothing of it (Home ignores filters). It now opens a tab next to Home / Library / Favourited (or All / Film / Serie TV / Documentario) with the list filtered by that value, and shows it; with Ctrl/Cmd held the tab opens in the background and the details stay on screen. Clicking a value that already has a tab shows that tab. Each tab keeps its own filters, search, sort, range filters and scroll position ([useValueTabs](src/renderer/src/hooks/useValueTabs.ts): switching saves the live list state of the view on screen and loads the target's, so the list logic did not change); the sidebar of a Video Mode tab offers the values of that tab's videos. Tabs close with × or a middle-click, and close when another folder is loaded. Home has a 🔀 Shuffle button that replaces its 24 videos with others not on it ([pickNewRandomIds](src/renderer/src/utils/videoList.ts), tested in [videoList.test.ts](src/renderer/src/utils/__tests__/videoList.test.ts)).

`61251a7`

## 2026-10-13 11:52 — feat(movies): ask before replacing an existing Archivio.xlsx

When `findExcelFile` finds no archive, `movies:load` builds a new `Archivio.xlsx` from the movie folders. If one already exists (the folder could not be listed, so it was missed), [createMovieArchivioFromFolders](src/main/MovieMode/metadata/movieParser.ts) now asks first through a popup from [index.ts](src/main/index.ts): **Keep and load it** (the default) loads the existing file, **Replace it** builds the new one; without a TMDb key no new archive can be built, so the existing one is kept without asking. Keeping it would still have emptied it, because the same unreadable folder left every movie unmatched and unmatched movies are deleted: an error reading the movies root now skips folder matching instead ([movieFolders.ts](src/main/MovieMode/metadata/movieFolders.ts)), so the movies load without their folders and the file is left alone. Tests in [movieParser.test.ts](src/main/MovieMode/metadata/__tests__/movieParser.test.ts) and [movieDriveErrors.test.ts](src/main/MovieMode/metadata/__tests__/movieDriveErrors.test.ts), which also cover the drive-error handling of the previous commit.

`0a6747d`

## 2026-10-13 11:52 — build(ts): tsconfig.web.json no longer uses options TypeScript 6 deprecates

VS Code (TypeScript 6) flagged `baseUrl` in [tsconfig.web.json](tsconfig.web.json); the project's TypeScript 5.9 does not. `baseUrl` only served nine type imports written `'src/shared/types/...'`, which now use the `@shared/...` alias like the rest of the renderer, and the `paths` entries start with `./`, which is required without `baseUrl`. `downlevelIteration`, also deprecated, is gone: it has no effect with `target: ES2020`. Both tsconfigs typecheck with TypeScript 5.9 and 6.0. The `ignoreDeprecations: "6.0"` the message suggests is rejected by TypeScript 5.9.

`0a6747d`

## 2026-10-13 11:43 — fix(movies): a drive error no longer deletes rows from the Excel archive or overwrites it

`parseMovieExcel` deletes the Excel rows of the movies whose folder it did not find. The folder walk ([movieFolders.ts](src/main/MovieMode/metadata/movieFolders.ts): `searchMovieFoldersRecursively`, `folderContainsVideo`, `findUnmatchedMovieFolders`, `calculateFolderSize`) caught and skipped every error, so a folder that could not be read while the drive was waking up left its movies unmatched, and their rows were deleted. `findExcelFile` returned `null` on any error, after which `movies:load` created a new `Archivio.xlsx` from the folders, overwriting the existing one with its LQ / CHECK / NOTE columns. All of them now rethrow transient drive errors (`isTransientDriveError` in [driveRetry.ts](src/main/driveRetry.ts), the codes `withRetry` retries), so the load is retried and nothing is written unless the scan completed; other errors (e.g. `EACCES` on a system folder) are skipped as before.

`ec94ae3`

## 2026-10-13 11:43 — fix(logs): renderer errors reach main.log, and info messages keep reaching it once the user .env is loaded

The renderer logs through electron-log ([main.tsx](src/renderer/src/main.tsx)), which needs `log.initialize()` in the main process before its messages are written to the file; it was never called, so renderer errors only reached DevTools. And `loadEnvFile` in [index.ts](src/main/index.ts) hid dotenv's output by patching `console.log` / `console.info` and then restoring the functions saved at startup, which undid the wrapping that writes them to the log file whenever the user `.env` was loaded (the packaged app with a TMDb key). It now passes dotenv's `quiet` option instead.

`ec94ae3`

## 2026-10-13 11:43 — refactor: App.tsx and movieParser.ts are split by mode and by job

[App.tsx](src/renderer/src/App.tsx) held the state of both modes in 1,659 lines; it now only shows the mode selection, and [VideoModeView](src/renderer/src/components/VideoMode/VideoModeView.tsx) / [MovieModeView](src/renderer/src/components/MovieMode/MovieModeView.tsx) own their mode's state. They share the filter, search and sort state ([useListControls](src/renderer/src/hooks/useListControls.ts)), the scroll restore ([useListScrollRestore](src/renderer/src/hooks/useListScrollRestore.ts)) and the list chrome (`AppHeader`, `ListLayout`, `ScanLoader`, `EmptyMessage`); the pure list logic is in [videoList.ts](src/renderer/src/utils/videoList.ts) and [movieList.ts](src/renderer/src/utils/movieList.ts). The picked folder is now loaded by the mode view's first effect, behind a ref so StrictMode's second run in development does not start a second scan. [movieParser.ts](src/main/MovieMode/metadata/movieParser.ts) (1,325 lines) keeps the three load entry points; cell values moved to `excelValues.ts`, folder-name matching to `folderNames.ts`, the folder walk to `movieFolders.ts`, TMDb to `tmdb.ts`, and the Excel update to `archiveWriter.ts`. No behaviour change: every moved function compares identical to the previous commit, and an end-to-end run of both modes (scan, search, sort, favourites, tag filters, detail views, type tabs, duration range, folder re-pick, Excel additions and deletions) gave identical results.

`ec94ae3`

## 2026-10-13 11:43 — build(ci): tests for drive retry, library load/save and tag parsing; CI on every push

`withRetry` moved from `index.ts` to [driveRetry.ts](src/main/driveRetry.ts) so it can be tested. New suites: [driveRetry.test.ts](src/main/__tests__/driveRetry.test.ts), [library.test.ts](src/main/VideoMode/metadata/__tests__/library.test.ts) (missing, truncated and wrong-shape files, filesystem errors thrown, no temp file left) and [scanner.test.ts](src/main/VideoMode/metadata/__tests__/scanner.test.ts) (the tag format). [ci.yml](.github/workflows/ci.yml) runs typecheck, lint and tests on every push and pull request. `build:mac` and `build:linux` now go through `npm run build`, so they typecheck like `build:win`. The README gives the data-folder paths for Linux and macOS (`vidbase`, lowercase: the packaged app has no `productName`), says logs go to one `main.log`, and explains the X11 default on Linux.

`ec94ae3`

## 2026-10-13 10:33 — fix(library): library.json is saved atomically and an unreadable one is kept instead of overwritten

`saveLibrary` ([library.ts](src/main/VideoMode/metadata/library.ts)) wrote `library.json` in place, which empties the file before writing it, so an external drive disconnecting mid-save left a half-written file. The next load could not parse it, treated the library as missing, and the next save rebuilt it from the scanned files alone, dropping every category and tag no current video used. Saves now go to `library.json.tmp`, are flushed to the drive, and are renamed over `library.json`, so the file is always either the old or the new version. An unreadable `library.json` (invalid JSON or not the `{ files, categories, tags }` shape) is moved to `library.corrupt-<timestamp>.json` before the library is rebuilt; if it cannot be moved, the load fails instead of returning `null`, so nothing gets overwritten.

`4107861`

## 2026-10-13 10:33 — chore: line endings are LF everywhere

The working copy had been checked out with CRLF while the repo stores LF, and both Prettier configs (`.prettierrc.yaml` and the `prettier/prettier` options in [eslint.config.mjs](eslint.config.mjs)) asked for CRLF, so on Linux `npm run lint` failed on every line and `npm run format` would have rewritten every file. Both now say `lf`, and [.gitattributes](.gitattributes) (`* text=auto eol=lf`) keeps checkouts LF on Windows too. Also adds [CLAUDE.md](CLAUDE.md) and this changelog.

`4107861`

## 2026-10-13 10:23 — chore(deps): refresh package-lock

Lockfile refresh within the existing `package.json` ranges (no direct dependency changed): electron 39.2.7 → 39.8.6, electron-builder 26.5 → 26.8, vitest 4.0 → 4.1, typescript-eslint 8.51 → 8.58 and their transitive dependencies.

`0055fcc`

## 2026-10-13 10:10 — feat(drive): keep external drives awake and retry transient I/O errors

Libraries on external drives failed when the drive had spun down. [driveKeepAlive.ts](src/main/driveKeepAlive.ts) stats the open library folder every 30 s (started when a folder is picked or movie mode loads, stopped on quit). The load/save/scan/tag-update/movie-load IPC handlers in [index.ts](src/main/index.ts) go through `withRetry`: up to 3 attempts with exponential back-off (2 s, 4 s) on `EIO`/`EAGAIN`/`EBUSY`/`ETIMEDOUT`/`EREMOTEIO`. For the retries to see those errors, `loadLibrary` now rethrows filesystem errors other than `ENOENT` instead of returning `null` (which also stopped a failed read from looking like "no library" and getting `library.json` overwritten), and `saveLibrary` rethrows after logging.

`1d0b127`

## 2026-10-13 10:10 — fix(linux): run on X11 to avoid the Wayland crash

Electron's Wayland (Ozone) backend segfaults during window creation on current Mutter releases (Ubuntu 25.10+). The backend is picked before the main script runs, so `app.commandLine.appendSwitch` is too late and has to come from Electron's command line: [electron.vite.config.ts](electron.vite.config.ts) passes `--ozone-platform=x11` through `ELECTRON_CLI_ARGS` for `npm run dev` (`VIDBASE_OZONE_PLATFORM=wayland` opts back in), and [electron-builder.yml](electron-builder.yml) adds it to the packaged launcher with `StartupWMClass: VidBase`. The same commit unpacks the ffmpeg, ffprobe and exiftool binaries from the asar, drops the snap target, and sets the Linux maintainer and the AudioVideo category.

`ddaa6b0`
