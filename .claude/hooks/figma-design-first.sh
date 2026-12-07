#!/bin/bash
# PreToolUse (Write|Edit): when a screen in app/src/app is about to change, remind the agent of the
# Design-first rule in CLAUDE.md. Never blocks; it only adds context.
file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  */app/src/app/*.tsx) ;;
  *) exit 0 ;;
esac
case "$file" in */_layout.tsx) exit 0 ;; esac

jq -n --arg file "${file##*/app/src/app/}" '{
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    additionalContext: ("Design-first rule (CLAUDE.md) for screen " + $file + ": build from its Figma frame, never invent UI in code. 1) Find the frame (file uRRG0z2UlrjjeuCzmTUE4G, Screens page 1:3 or the flow page). 2) Load the figma-design-to-code skill and call get_design_context on it. 3) No frame, or Figma unreachable: stop and design it first (figma-generate-design) or ask; do not build ahead. 4) Name the frame in the file doc comment (frame code, Sheet content/... or Figma node id); screens-figma.test.ts checks this. 5) Compare a simulator screenshot with get_screenshot of the frame. 6) Layout changes: update the Figma frame too. Small non-layout edits (copy keys, logic, bug fixes) only need step 4 to stay true.")
  }
}'
