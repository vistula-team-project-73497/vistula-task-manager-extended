# Vistula Task Manager Extended

**Student ID:** 73497

- [Live application](https://vistula-team-project-73497.github.io/vistula-task-manager-extended/)
- [Statistics](https://vistula-team-project-73497.github.io/vistula-task-manager-extended/statistics.html)
- [Application information](https://vistula-team-project-73497.github.io/vistula-task-manager-extended/info.json)

## Database

The application stores its data in Supabase. The `categories` table contains
an automatically generated ID and a name. The `tasks` table contains an
automatically generated ID, a title, an optional description, a completion
status that defaults to `false`, and a category ID.

`tasks.category_id` is a foreign key that references `categories.id`.
Each task belongs to one category, and each category can contain many tasks.
See [`database.sql`](./database.sql) for the schema and row-level security policies.

## REST API examples

The examples use category ID `1` for University. For the `PATCH` request,
replace `TASK_ID` with the ID of an existing task.

```text
GET   /rest/v1/categories?select=*
POST  /rest/v1/categories
      {"name":"Study"}

GET   /rest/v1/tasks?select=*,categories(name)
GET   /rest/v1/tasks?category_id=eq.1
GET   /rest/v1/tasks?completed=eq.false
GET   /rest/v1/tasks?category_id=eq.1&completed=eq.false

PATCH /rest/v1/tasks?id=eq.TASK_ID
      {"category_id":1}
```

## Merged pull requests

- [Makar Matviienko (71485) added statistics to my project](https://github.com/vistula-team-project-73497/vistula-task-manager-extended/pull/1)
- [I (73497) added statistics to Makar's project](https://github.com/vistula-team-project-71485/vistula-task-manager-extended/pull/1)