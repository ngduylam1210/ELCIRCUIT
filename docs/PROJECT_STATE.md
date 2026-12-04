# Project state

## Implemented and verified

- Ten main sections with deep links, site search, active navigation and responsive layouts.
- Six illustrated learning regions and twelve lessons are accessible in any order. The skills graph suggests a learning path. Quizzes record completion and achievements follow actual activity. The platform also includes a searchable library with 26 components and subject filtering, and a browser-local profile, history and missions.
- Thirteen analytical circuit examples with SVG schematics, adjustable parameters, run/pause/step/reset, live readings, current direction and voltage traces. The six added circuits model a loaded Zener regulator, steady-state RC filtering, NAND, XOR, energizing a series RL circuit and PWM with a resistive load.
- The simulation workspace has one circuit picker grouped by subject. It replaces the active model in place and starts the chosen circuit with its default settings. Direct circuit links still set the initial model.
- Circuit analysis accepts a description or uploaded/pasted PNG or JPG. The matched model has editable parameters, inspection and waveform-time controls, a component connection table and JSON netlist. Findings and proposed changes are compared with the interpreted input.
- Text analysis runs locally with the 13 supported circuit models. The optional server-side vision adapter is configured independently. See [Architecture](ARCHITECTURE.md#circuit-analysis).
- Eighteen interactive formula examples across basic, analog, digital and industrial electronics. Each has bilingual assumptions, an equation, constrained inputs and a calculated result. Model notes link to related formulas where available.
- Expanded simulation canvas with zoom, fit, drag and keyboard pan, session-persistent panel toggles, color-coded net roles, selectable wires, connection markers and separate voltage labels.
- Five practice experiments with saved predictions, simulator readings and optional user-entered physical measurements.
- Vietnamese by default and English available in the header. Language changes in place and persists in the browser. Both languages cover learning and simulation content.
- The interface bundles Vietnamese-capable Noto Sans and Noto Serif subsets for body text, headings and input controls. Display names normalize to Unicode NFC on save. The local circuit description parser accepts both precomposed and combining Vietnamese accents.
- Seven supplied PDFs are indexed in a bilingual reading library with PDF page locators and contextual links from Explore, lessons, components and simulation notes. The PDF files stay in `documents/` outside the web build.
- The app uses the original generated field-station and island artwork. Supplied images stay in `designs/`.

## Validation

- `npm run build` passed, including TypeScript checking.
- `node --test tests/engine.test.mjs tests/browser.mjs` covers 13 computation tests and the Chrome suite. Chrome exercised the production build at 360, 768, 1024 and 1440 px in English and Vietnamese, including language persistence and in-place switching, wire and label separation for all 13 circuits, current directions in the parallel circuit, rectifier polarity changes, zoom/pan/fit and the mobile tool panel.
- Computation tests cover Zener branch balance, RC cutoff magnitude and phase, the complete NAND/XOR truth tables, RL step current, PWM averaged quantities and formula calculator domains. Browser checks include subject filters, an Ohm-law calculation, NAND input selection and a PWM duty change.
- Dashboard and simulation screenshots for desktop and mobile are in `test-results/`.
- The browser suite opens the reading library from Explore, checks all seven entries, verifies Vietnamese and English page locators, and follows the rectifier's reading link to Hart.
- A fresh browser can open all six regions and twelve lessons before completing a quiz. The browser suite checks the field guide and quiz on each lesson and verifies that progress is still zero after browsing.
- The browser suite switches all thirteen circuits through the same picker without changing the URL, and tests picker focus, model reset, Vietnamese labels and the mobile layout.
- Circuit analysis tests cover English and Vietnamese value extraction, known and unknown model matching, LED limiter and orientation changes, resistor power warnings, structured data validation, and the image endpoint with an injected provider. Chrome covers upload, paste, image preview, loading, correction comparison and parameter changes. The full run passed 20 tests. The Vite preview returned HTTP 200 for the app and the expected HTTP 503 for image analysis with no key. Live vision was outside the verification environment.
- `node --test tests/engine.test.mjs tests/analysis.test.mjs tests/browser.mjs` passed 21 tests after the font update. Chrome verifies both local font families, simulates Vietnamese input composition and confirms that the saved name keeps its accents after reload.

## Source review

| Supplied PDF | Reading-library entry and use |
| --- | --- |
| `dc_dc_book_of_knowledge.pdf` | DC/DC Book of Knowledge · buck, output ripple and LED drive |
| `Daniel W. Hart-Power Electronics-McGraw-Hill Science_Engineering_Math (2010).pdf` | Power Electronics · switching, power, half-wave rectification and DC/DC. The copyright page gives 2011. |
| `10.1201_9780203009406_previewpdf.pdf` | Electrical Measurement, Signal Processing, and Displays · voltage measurement and oscilloscope readings |
| `1667824500HANDBOOK OF BIOMEDICAL INSTRUMENTATION (R S Khandpur) (1).pdf` | Handbook of Biomedical Instrumentation · transducer fundamentals and performance |
| `TAI LIEU HOC MÔN ĐIÊN TỬ Ô TÔ.pdf` | Bài giảng Điện tử ô tô · ECU, sensors and actuators |
| `Sơ đồ mạch điện Hệ thống chiếu sáng.pdf` | Sơ đồ mạch điện hệ thống chiếu sáng · lamp, relay and switch examples |
| `Sodo Cac thanh phan o to.pdf` | Các thành phần chính trong cấu tạo ô tô · vehicle overview, reviewed as a rendered page |

## Current scope

- Learner records are local to the browser. The application has no backend sign-in or cross-device sync.
- Simulation uses fixed-topology, educational analytical models with their assumptions documented alongside each circuit.
- In the managed Windows session, Vite's development server reports `spawn EPERM` during on-demand source transformation. Build and use `npm run preview` in that environment.
