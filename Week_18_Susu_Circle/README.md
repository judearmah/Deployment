# Susu Circle

A susu is a savings group where members contribute regularly and take turns receiving the pot. This is Step 11 of the Susu Circle project: the React frontend connects to `susu-circle-api` backed by MongoDB Atlas and Mongoose, so groups, members, contributions, and users persist across restarts.

## Built with

- [React](https://react.dev) (via [Vite](https://vite.dev)) and [React Router](https://reactrouter.com)
- [Tailwind CSS](https://tailwindcss.com) v4
- [axios](https://axios-http.com) for requests
- [Express](https://expressjs.com/) + [Mongoose](https://mongoosejs.com/) + MongoDB Atlas (`susu-circle-api/`)

## Run it

You need two terminals, because the API server and the React app are separate.

**Terminal 1: the API server** (keep it running)

```bash
cd susu-circle-api
npm install
cp .env.example .env
# Add your MongoDB Atlas connection string to MONGO_URI in susu-circle-api/.env
npm run dev
```

This connects to MongoDB and serves the API at `http://localhost:4000`.

**Terminal 2: the React app**

```bash
npm install
npm run dev
```

Then open the address Vite prints (usually `http://localhost:5173`).

If the server is not running, the app shows "Could not reach the server" with a **Try again** button. Start the server and press it.

To use a different server address, create a `.env` file in the root folder with `VITE_API_URL=http://localhost:4000`.

## The data (MongoDB collections)

| Collection | Fields |
| --- | --- |
| `users` | `_id`, `name`, `email`, `passwordHash` |
| `groups` | `_id`, `ownerId`, `name`, `amount`, `frequency`, `startDate` |
| `members` | `_id`, `groupId`, `name`, `paid` |
| `contributions` | `_id`, `groupId`, `memberId`, `memberName`, `amount`, `date` |

Members and contributions point to their group with `groupId`. The app joins them in `App.jsx` so each group carries its own members and contributions. Totals and progress are calculated every time and never stored.

## CRUD: what talks to the server

| Action | Request | Where in the app |
| --- | --- | --- |
| **Read** | `GET /groups`, `GET /members`, `GET /contributions` | `useFetch` in `App.jsx` |
| **Create** | `POST /groups` | Create group form |
| **Create** | `POST /members` | Add member box on a group page |
| **Create** | `POST /contributions` | Record a contribution form |
| **Update** | `PATCH /members/:id` with `{ paid }` | Mark paid / Mark pending button. Recording a contribution also marks the member paid |
| **Delete** | `DELETE /members/:id` | The ✕ button on a member |
| **Delete** | `DELETE /groups/:id` (members and contributions of the group are deleted first) | Delete group button |

## Loading, error and saving messages

- **Reading:** a loading message while the lists load, and an error message with **Try again** if they fail (`DataGate`).
- **Writing:** a message at the bottom of the screen says "Saving…", then "Saved", or shows the error with a **Dismiss** button (`RequestStatus`). Buttons are disabled while a request is running, so nothing is sent twice.
- **Server and page stay in step:** the page only changes after the server answered successfully, using what the server returned. A failed save leaves the page and the form as they were. If a delete or a contribution partly succeeds, the lists are reloaded from the server.

## How the code is organised

- `src/api.js`: one axios instance with the `baseURL` and a helper that turns errors into readable messages.
- `src/hooks/useFetch.js`: loads a list with `async`/`await`, tracks `loading` and `error`, cancels the request when the component goes away, and offers `refetch`.
- `src/hooks/useForm.js`: controlled form state. After a valid submit it waits for the save and only resets the form if the save worked.
- `src/utils/validation.js`: plain validation functions for the two forms.

## Project structure

```
db.json
src/
  api.js
  components/
    Header  Navbar  DataGate  RequestStatus  Field
    GroupList  GroupSummaryCard  GroupCard  MemberRow
    RecordContributionForm  ContributionList
  hooks/
    useFetch.js  useForm.js
  pages/
    Home  GroupsPage  CreateGroupPage  GroupPage  NotFound
  utils/
    totals.js  validation.js  dates.js
  App.jsx
  main.jsx
vercel.json
```

## Routes

| Route | Page |
| --- | --- |
| `/` | Home with an at-a-glance summary |
| `/groups` | All groups |
| `/groups/new` | Create group |
| `/groups/:id` | One group: members, record a contribution, contribution history, delete group |
| `*` | Not Found |

## Validation rules

| Field | Rule |
| --- | --- |
| Group name | Required, 2 to 40 characters |
| Amount (both forms) | Required, a valid number, greater than 0 |
| Frequency | Must be weekly or monthly |
| Start date | Required, a real date |
| Member | Required |
| Contribution date | Required, a real date, and not in the future |
