# ASO Screenshot Localizer v2

Figma plugin for automated localization of App Store / Google Play screenshots. Translates text to selected languages using AI and creates ready-to-use localized frame copies.

## Features

- **Frame Scanning** — extracts all text layers from selected frames
- **Selective Translation** — choose which texts to translate
- **36 Languages** — European, Asian, and RTL (Arabic, Hebrew)
- **AI Translation** — via OpenRouter API (Gemini, GPT, Claude, or any custom model)
- **Custom Models** — use any OpenRouter model by entering its slug
- **Style Preservation** — gradients, fills, and text styles carry over to copies
- **RTL Support** — automatic right alignment for Arabic and Hebrew
- **Custom Prompts** — add context for more accurate translations

## Installation

1. Download or clone this repository
2. In Figma: **Plugins → Development → Import plugin from manifest**
3. Select the `manifest.json` file

## Usage

### 1. Get an API Key

Register at [openrouter.ai](https://openrouter.ai) and create an API key.

### 2. Launch the Plugin

In Figma: **Plugins → Development → ASO Screenshot Localizer**

### 3. Scan Frames

1. Select frames with screenshots
2. Click **"Scan Selected Frames"**
3. Expand each frame to see text fields
4. Uncheck texts you don't want to translate

### 4. Configure

- **API Key** — your OpenRouter key
- **Model** — choose AI model or select "Custom" to enter any model slug
- **Source Language** — original language or auto-detect
- **Target Languages** — select languages for translation

### 5. Translate and Create

1. Click **"Translate"** — plugin sends texts to AI
2. Click **"Create Copies"** — localized frames appear below originals

## Custom Models

Select "Custom..." from the model dropdown and enter any OpenRouter model slug:

```
xiaomi/mimo-v2-flash:free
meta-llama/llama-3-70b-instruct
mistralai/mistral-large
```

Browse available models at [openrouter.ai/models](https://openrouter.ai/models)

## Custom Prompts

In "Prompt Settings" you can add context for AI:

```
This is a habit tracking app.

Screen 1: Onboarding
- "Start Today" — motivational call-to-action
- "Your Habits" — list header

Translate with ASO in mind — text should be catchy and persuasive.
```

### Prompt Variables

- `{SOURCE_LANG}` — source language
- `{TARGET_LANG}` — target language
- `{TEXTS_JSON}` — JSON array of texts to translate

## Supported Languages

| Code | Language | Code | Language |
|------|----------|------|----------|
| en | English (US) | ja | Japanese |
| en-GB | English (UK) | ko | Korean |
| de | German | zh-CN | Chinese Simplified |
| fr | French | zh-TW | Chinese Traditional |
| es | Spanish | th | Thai |
| es-MX | Spanish (Latam) | vi | Vietnamese |
| it | Italian | id | Indonesian |
| pt | Portuguese | ms | Malay |
| pt-BR | Portuguese (BR) | hi | Hindi |
| nl | Dutch | ar | Arabic * |
| pl | Polish | he | Hebrew * |
| ru | Russian | tr | Turkish |
| uk | Ukrainian | sv | Swedish |
| el | Greek | no | Norwegian |
| cs | Czech | da | Danish |
| sk | Slovak | fi | Finnish |
| hu | Hungarian | hr | Croatian |
| ro | Romanian | ca | Catalan |

\* RTL languages — automatically aligned right

## AI Models

| Model | Speed | Quality | Cost |
|-------|-------|---------|------|
| Gemini 2.5 Flash | Fast | Good | Cheap |
| Gemini 2.5 Pro | Medium | Excellent | Medium |
| Gemini 3 Pro Preview | Medium | Excellent | Medium |
| GPT-5.2 | Medium | Excellent | Expensive |
| Claude Sonnet 4 | Medium | Excellent | Medium |
| Custom | Varies | Varies | Varies |

## Project Structure

```
├── manifest.json    # Plugin configuration
├── code.js          # Backend — Figma API interactions
├── ui.html          # Frontend — UI and API calls
└── README.md
```

## Settings Persistence

The plugin automatically saves to localStorage:
- API key
- Selected model (including custom model slug)
- Source language
- Custom prompt
- Excluded texts

## Known Limitations

- Fonts must be available in your Figma workspace
- Texts with mixed styles (different fonts in one field) may not work correctly
- Each language is translated with a separate API request

## License

MIT
