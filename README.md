# StudyFlow – Student Task Manager

StudyFlow is a small full-stack web application that helps students organize assignments, subjects, priorities and deadlines.

## Features

- Create and delete tasks
- Assign a subject, due date and priority
- Change task status: To Do, In Progress or Completed
- Search tasks by title or subject
- Filter tasks by status
- Dashboard with task statistics
- Persistent storage with SQLite
- Responsive layout for desktop and mobile

## Tech stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Python, Flask
- **Database:** SQLite, SQL
- **Communication:** JSON REST API using Fetch

## Run locally

Requires Python 3.9 or newer.

1. Clone or download this repository.
2. Open a terminal in the project folder.
3. Create and activate a virtual environment:

  
    **macOS / Linux**

    ```bash
    python3 -m venv .venv
    source .venv/bin/activate
    ```


   
    **Windows**
    
    ```bash
    py -m venv .venv
    .venv\Scripts\activate
    ```


4. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

5. Start the application:

   ```bash
   python app.py
   ```

6. Open http://127.0.0.1:5000 in your browser.

The SQLite database is created automatically the first time the application starts.

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | List tasks; supports `status` and `search` query parameters |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/<id>` | Update a task's status |
| DELETE | `/api/tasks/<id>` | Delete a task |
| GET | `/api/stats` | Get dashboard statistics |

## Example task JSON


```json
{
  "title": "Prepare database project",
  "subject": "Databases",
  "due_date": "2026-12-15",
  "priority": "High"
}
```


## Project structure

```text
studyflow/
├── app.py
├── requirements.txt
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── app.js
    └── style.css
```
