# Jimeng Cutout Interaction Blueprint

## Scope

- Target implementation: `画布tab/canvas-editor.tsx` and `画布tab/canvas-editor.css`
- Interaction model: click-driven editing mode with pointer-driven mask correction
- Evidence: user-provided screenshots of the cutout toolbar and active mask state
- Live-page limitation: the signed-in Jimeng canvas tab was found, but its interaction tree repeatedly timed out through browser control, so no unverified computed CSS values are claimed here.

## State Model

1. Image selected: the normal image action toolbar is visible.
2. Cutout opened: the image is duplicated into an editing overlay, the normal composer is hidden, and the cutout toolbar follows the image.
3. Automatic selection: the full image receives a blue translucent overlay; the selected subject is represented by a checkerboard/alpha selection treatment.
4. Manual correction:
   - Brush adds pixels to the retained alpha mask.
   - Eraser removes pixels from the retained alpha mask.
   - Quick select adds a rectangular retained region.
   - Undo/redo operate on mask edits, not on the tldraw document.
5. Confirm: the control below the image creates a transparent PNG and inserts it into tldraw.

## Toolbar

- Order: Brush, Eraser, Smart recognition, Quick select, divider, Undo, Redo.
- Icon hit area: 36 × 36 px.
- Icon source: `@icon-park/react`.
- Active tool: dark raised fill.
- Confirmation is not part of the top toolbar; it appears below the image.

## Mask Display

- The image remains visible beneath the editing state.
- Non-selected/background area: translucent blue overlay.
- Selected/removed alpha area: checkerboard treatment with a subtle light edge.
- Manual edits render above the automatic mask.

## Fine Controls

- Brush size range: 8–80.
- Image zoom range: 100%–250%.
- Controls follow the image and remain below it.

## Output

- With no manual edits, the host default image model is requested for automatic subject removal.
- With manual edits, a browser canvas applies the shared mask to the original pixels using `destination-in` and exports PNG, preserving a real Alpha channel.

## Known Gap

- The live Jimeng page could not be inspected for exact computed spacing, easing, or proprietary segmentation-mask data.
- The local UI does not fabricate a centered automatic mask. With no manual selection, confirmation delegates automatic subject removal to the host model; manual mode starts with an empty alpha mask.
