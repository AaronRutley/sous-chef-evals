# Sous Chef Evaluator

A simple Next.js app to evaluate system prompts with Google's Gemini API, featuring audio chat capabilities.

## Setup

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Environment Variables**:
    Create a `.env.local` file in the root directory and add your Gemini API Key:
    ```
    GEMINI_API_KEY=your_api_key_here
    ```
    You can get an API key from [Google AI Studio](https://aistudio.google.com/).

3.  **Run the App**:
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

-   **System Prompt Evaluation**: Edit the system prompt and recipe context in real-time.
-   **Audio Chat**: Record your voice to interact with the "Sous Chef" (requires microphone permissions).
-   **Gemini 1.5 Flash**: Uses the fast and multimodal Gemini 1.5 Flash model.

## Tech Stack

-   Next.js 15 (App Router)
-   Tailwind CSS
-   Google GenAI SDK (`@google/genai`)
-   Lucide React (Icons)
