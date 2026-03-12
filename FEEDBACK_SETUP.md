# PlayML Feedback Integration

A Google Sheets integration has been added to the PlayML dashboard for users to send feedback and suggestions.

Since PlayML is a static HTML/JS frontend, a small Python backend (`feedback_server.py`) is required to securely connect to the Google Sheets API using a service account (`credentials.json`).

## 1. Google Sheets Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Enable the **Google Sheets API** and **Google Drive API**.
4. Create a **Service Account**.
5. Generate a new JSON key for the service account and save it as `credentials.json` directly in the `PlayML-main` folder.
6. Create a new Google Sheet named **`ResearchAI_Feedback`**.
7. Create a worksheet (tab) inside it named **`Messages`**.
8. **CRITICAL:** Share this Google Sheet with the `client_email` found inside your `credentials.json` file, and give it **Editor** access.
9. Add the following headers to the first row of the `Messages` worksheet:
   - `timestamp`
   - `name`
   - `email`
   - `message`

## 2. Python Backend Setup

In your terminal, navigate to the `PlayML-main` directory and install the required dependencies:

```bash
pip install -r requirements.txt
```

Run the local server:

```bash
python feedback_server.py
```

The server will start on `http://localhost:5000`.

## 3. Frontend Usage

1. Start your local PlayML frontend (e.g., using Live Server or `npx http-server`).
2. Scroll to the bottom of the page to the **Feedback & Suggestions** section.
3. Submit a message.
4. The frontend will send the data to the local Python server, which will append the row to the Google Sheet.
