# Architecture

React with TypeScript and Vite. The shell owns hash navigation and local progress. Feature views consume structured curriculum. TypeScript circuit definitions feed the analytical engine, schematic and waveform sampler. SVG displays technical symbols and diagrams.

`simulation/diagramLayout.ts` holds the fixed schematic geometry and assigns net roles from model results. `CircuitCanvas.tsx` handles the viewport, component selection, wire inspection and current overlays. Open panel preferences live in session storage.

`i18n.tsx` owns language selection, message lookup and measurement formatting. English source messages are the shared keys and fallback. Vietnamese interface and teaching copy live in `src/locales/`. Language choice uses a local storage key independent of learner progress.

## Circuit analysis

- `src/analysis/describe.ts` matches English and Vietnamese text to the simulator's supported topologies and extracts stated values into a shared detection schema. `checks.ts` creates deterministic findings and a proposed variant. `netlist.ts` generates a connection table and educational JSON from that model. The analysis page reuses the simulation engine and SVG canvas.
- The optional `POST /api/circuit-analysis` endpoint is mounted in Vite dev and preview by `vite.config.mjs`. It accepts PNG or JPEG images up to 5 MB plus an optional description, calls the OpenAI Responses API with structured output, and validates the transcription before sending it back. Images are sent only on submission. The application does not write uploads or transcripts to disk.
- For local preview, use Node 24 and run `npm run build` followed by `npm run preview`. Set `OPENAI_API_KEY` in the server process environment to enable image transcription. `ELCIRCUIT_VISION_MODEL` can override the default `gpt-4.1-mini` with a model that supports image input and structured output. The browser does not receive the key. Static hosting still supports text and needs a server adapter for the image endpoint. A public deployment should provide its own authenticated service route with usage controls.
- An unknown topology stays unmatched. Assumed values are editable and distinct from extracted values. Automatic changes are limited to supported cases, including LED orientation, current limiting and an estimated resistor rating. Pin numbering, pull resistors, decoupling, switching losses and similar device-specific issues are review items. The netlist format describes an educational model rather than a SPICE import.
