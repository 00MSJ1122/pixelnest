# AIbubu Pixel Room Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Build a real editable pixel room with persistent furniture and an interactive existing pet.
**Architecture:** A pure grid model and Pinia layout store drive a Vue room editor. Existing pet rendering gains an optional visual movement override; Tauri events synchronize manual interactions without changing monitor scores. Development preview uses explicit isolated sample state.
**Tech Stack:** Vue 3, TypeScript, Pinia, SVG/CSS, Tauri 2, Vitest.
**Spec:** docs/superpowers/specs/2026-12-15-room-design.md
**Authorization:** User approved the complete version and requested direct implementation on 2026-12-15. Execute inline without another process approval.

## Global Constraints
- 12×8 grid, 8 furniture types, maximum 40 items, no rotation.
- Solid furniture cannot overlap, exceed bounds or cover the current pet; rugs form an independent walkable layer.
- Undo/redo limit 20; persist valid committed layout only under aibubu-room-v1.
- Room movement and interactions do not modify real activity/step/energy data.
- Preserve existing skins, statistics and social functions; use local original furniture art and bilingual copy.
- Source remains in D:/ai-bubu on codex/ui-interactions; do not push or modify Husky hooks.

## Review Focus
- Pointer release outside the board must cancel rather than commit a stale valid preview.
- Corrupt, oversized, unknown-version and overlapping saved layouts must recover without deleting the source backup.
- Full/blocked rooms and changed layouts must cancel stale paths and report unreachable targets.
- Cross-window events must validate actions and not echo indefinitely.
- Reduced motion, narrow windows and storage failures must retain usable controls and truthful save status.

## File Structure
- room/model.ts: catalog, layout types, collision, pathfinding and decoding.
- stores/room.ts: editor transactions, persistence, undo/redo and save errors.
- room/FurnitureSprite.vue: original SVG furniture art.
- room/RoomScene.vue: grid rendering, pointer editing and keyboard movement.
- room/RoomView.vue: editor UI, palette controls and pet interaction toolbar.
- room/useRoomPet.ts: scoped movement timers and manual feedback.
- room/*.test.ts, stores/room.test.ts: behavioral coverage.
- Existing App.vue, SocialPanel.vue, PetRenderer.vue, theme.css, useI18n.ts: integration.
- dev/preview.ts and scripts/preview-room.mjs: explicit development preview.
- Native window configuration and updater handling: safe custom edition integration.

### Task 1: Grid model and saved editor state
**Interfaces:** FurnitureType, RoomItem {id,type,x,y}, Point {x,y}, RoomLayout {version:1,items,wall,floor}; CATALOG; createDefaultLayout(); canPlace(items,item,pet?,ignoreId?); findPath(items,start,end): Point[] | null; decodeLayout(raw): RoomLayout.
Store exposes layout, selectedId, editing, saved, recovered, canUndo/canRedo, add(type,point,pet), move(id,point,pet), remove(id), undo(), redo(), setPalette(), reset().
- [x] Write tests for bounds, same-layer collision, rug/solid independence, pet protection, BFS obstacle avoidance/unreachable, invalid save, 40-item cap, undo/redo and failed persistence.
- [x] Run pnpm --filter aibubu exec vitest run src/room/model.test.ts src/stores/room.test.ts. Expected: new modules missing.
- [x] Implement the model and store using the interfaces above. IDs are unique local values; validate object shapes before use.
- [x] Run the same command. Expected: all new tests pass.
- [x] Commit task paths using Conventional Commits; record evidence in ledger.

### Task 2: Playable room and furniture editor
**Consumes:** Task 1 interfaces and existing PetRenderer/skin store.
**Produces:** RoomView, RoomScene and useRoomPet; a live editable stage.
- [x] Test scene coordinate conversion, pointer cancellation, keyboard moves and editor actions; test room pet path cancellation and reduced-motion behavior.
- [x] Run the targeted tests. Expected: missing new components/composable.
- [x] Implement original 8-type SVG furniture art, depth ordering, floor/drag previews, palette/catalog, selection/remove/reset confirmation and undo/redo controls.
- [x] Implement click-to-walk, ambient roam and pat/poke/wave/celebrate feedback with timer cleanup. Provide PetRenderer optional movementOverride without mutating monitored movement.
- [x] Run targeted model/store/room tests. Expected: pass.
- [x] Commit task paths and record evidence.

### Task 3: Desktop integration, theme and isolated preview
**Consumes:** RoomView and existing monitor/skin/social stores.
**Produces:** Default room tab, warm/dark themes, working preview command and native interaction routing.
- [x] Add tests for right-button release not causing pat, validated cross-window actions and renderer override.
- [x] Run targeted tests and observe failures for missing behavior.
- [x] Integrate room tab/shortcuts, 960×760 resizable window with 720×600 minimum, theme tokens and bilingual labels.
- [x] Native context menu exposes pat/wave/celebrate/open room. Explicit event targets prevent feedback loops.
- [x] Isolate custom edition identifier and disable upstream update installation. Keep credits/license.
- [x] Add development-only preview initialization and /skins asset route; preview uses separate layout key and labelled sample state.
- [x] Run pnpm build, pnpm test, pnpm lint:check. Expected: pass or document independently reproduced baseline failures by name.
- [x] Commit paths and record evidence.

### Task 4: User interaction verification and delivery
- [x] Start preview; verify placement, drag/drop, invalid placement, remove, undo/redo, refresh persistence, walking, reactions, skins, theme, default/narrow sizes.
- [x] Fix actual failures with regression tests where behavior warrants them.
- [x] Save screenshots and Chinese launch/feature notes in chat outputs; add a Windows launcher in D:/ai-bubu.
- [x] Run final build, full tests and lint once after final changes. Record exact summaries.
- [x] Have a fresh reviewer inspect the entire change against the approved spec; fix important findings in one tested pass.
- [x] Finish local branch, report source path, launch method, checks and native build limitations. Do not push.
