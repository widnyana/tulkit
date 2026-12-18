# Changelog

## [1.3.1] - 2026-12-18

### Other

- 41515a0 chore(deps): bump mermaid from 12.3.0 to 12.4.1 (#82)

## [1.3.0] - 2026-12-18

### Features

- b4e9f37 feat(bike-fit): add bike fit knee angle tool (#55)

### Other

- 173a833 chore(deps-dev): bump @types/react from 19.3.0 to 19.3.3 (#76)
- bceeeb9 chore(deps): bump actions/setup-node from 7.1.0 to 7.2.0 (#75)
- d6cc472 chore(deps-dev): bump baseline-browser-mapping from 2.11.38 to 2.11.44 (#77)
- b832310 chore(deps): bump tailwind-merge from 3.7.0 to 3.7.3 (#78)

## [1.2.8] - 2026-12-18

### Other

- cde5b3c chore(deps): bump effect from 4.1.5 to 4.2.1 (#79)

## [1.2.7] - 2026-12-18

### Other

- 94932bc chore(deps): bump @next/mdx from 16.4.6 to 16.5.0 (#80)

## [1.2.6] - 2026-12-18

### Other

- 70c7d06 chore(deps): bump next from 16.4.6 to 16.5.0 (#81)

## [1.2.5] - 2026-12-18

### Other

- 0a24284 chore(deps): bump gpx-builder from 6.0.0 to 6.1.0 (#83)

## [1.2.4] - 2026-12-09

### Bug Fixes

- d7fabc2 fix(invoice): keep the actual JSON parse error in the import-failure toast
- bf51029 fix(invoice): surface localStorage write failures instead of swallowing them
- 4248a39 fix(invoice): require at least one line item
- 97e752b fix(invoice): stop reserving blank space for empty recipient email/phone
- df99afc fix(invoice): parse yyyy-mm-dd invoice dates in local time, not UTC
- 5edf1f1 fix(invoice): surface the debounced save's validation failures to the user
- 922a1d6 fix(invoice): gate preview and download on the real invoice schema
- 97ce40c fix: move tip jar link to bottom of footer meta column
- 9055585 fix(invoice): flatten canvas-exported images and stop unneeded PDF remounts
- 6a2eca2 fix(invoice): enforce the API body-size cap against real bytes read

## [1.2.3] - 2026-12-09

### Other

- 82434a2 chore(deps): apply remaining dependabot bumps (#74)

## [1.2.2] - 2026-12-09

### Other

- f262f08 chore(deps): batch land dependabot PRs #65-#72 (#73)

## [1.2.1] - 2026-12-09

### Bug Fixes

- b3a38f9 fix(hooks): gate pre-push on both pnpm and bun audits
- 07393ed fix(deps): force patched dompurify and audit pnpm lockfile
- e5d724e fix(invoice): stop stale tax row and payment method mismatches

### Other

- 7e9c487 chore(deps): update lockfile for dompurify override
- 90ee6c0 chore: migrate tool pins from .tool-versions to mise.toml
- a472b67 chore(deps): update direct dependencies to latest

## [1.2.0] - 2026-11-24

### Features

- 7925f43 feat(gpx): gate map interaction behind a click and draw route direction as chevrons
- 8945d24 feat(gpx): mark the last viewed library route
- 70c0be4 feat: acknowledge navigation with a progress bar and route fade
- 91f3609 feat(gpx): let the plan-tab map grow with the viewport on tablet and desktop
- 4a900ad feat(gpx): replace the mobile tab strip with a folding-fan menu button
- 55738cf feat(gpx): add BYOK elevation-gain estimate to the result panel
- aaba772 feat(gpx): put the map first and let it grow with the viewport in the view tab
- 1e6ced2 feat(gpx): estimate elevation gain via OpenTopography or Google
- 605442b feat(gpx): respect device safe-area insets
- 00f77fb feat(gpx): turn the missing-entry dialog into a bottom sheet on mobile
- 39c3740 feat(gpx): enlarge route point row actions for touch
- a5749db feat(gpx): size map panels to the viewport and enlarge map control buttons for touch
- 0c93f04 feat(gpx): make the tool tab strip scroll on small screens
- 9bbfc80 feat(gpx): proxy Google's elevation API for the browser

### Bug Fixes

- d146628 fix(gpx): ignore extension-injected attributes when hydrating the page wrapper
- 78ae10b fix(gpx): use design-system tokens for the fan sticks
- 70b3508 fix(gpx): render the section menu as wooden fan sticks
- 34a983b fix(gpx): replace scrolling tab strip with a static grid and short mobile labels

### Other

- 200f6a3 refactor(gpx): share the elevation-gain noise filter
- 7e2456f ci: bump the release workflow actions to v7

## [1.1.0] - 2026-11-23

### Features

- a378807 feat(api): extend the schema allowlist with full origins
- f61a18b feat(ui): show the version and commit in the footer
- 188e27a feat(release): version on push with a changelog and tag

### Bug Fixes

- 86bb610 fix(release): derive the first base from the version commit
- 2241dd2 fix(release): set the committer identity before tagging
- e2df3b2 fix(api): build the elevation request from a constant origin
- c67ca0f fix(ui): scan tags and render diagrams in place
- 17d0273 fix(api): pin outbound fetches through typed lib/net boundary

### Other

- 9ca236d docs: add a security policy
- 366c06d test: retry the palette shortcut until the listener is attached
- 3a47860 docs: record the release rule
