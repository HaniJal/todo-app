# TODO List: React Native + NodeJS/Express + Redis

```
todo-app/
├── backend/          Express API on http://localhost:3001, stores data in Redis
│   ├── server.js        the three routes + startup
│   ├── redisClient.js   Redis connection (reads .env)
│   ├── .env.example     template for your Redis Cloud details
│   └── package.json
├── mobile/           React Native app (Expo), runs on web, iOS and Android
│   ├── App.js        all app logic and UI
│   └── package.json
├── postman/
│   └── TODO-backend.postman_collection.json
└── VIDEO_GUIDE.md    step-by-step plan for the verification video
```

## 1. Create a free Redis Cloud database (as shown in class)

1. Sign up at **redis.io** and create a database on the **Essentials, 30 MB free** plan.
2. On the database page, copy the **public endpoint**, the **username** (`default`) and the **password**.
3. In the `backend` folder, copy `.env.example` to a new file named **`.env`** and fill in your details:
   ```
   PORT=3001
   REDIS_HOST=redis-12345.c1.us-east-1-2.ec2.redns.redis-cloud.com
   REDIS_PORT=12345
   REDIS_USERNAME=default
   REDIS_PASSWORD=your-password
   ```
   Split the endpoint at its **last colon**: the part before it is `REDIS_HOST` and the number after it is `REDIS_PORT`.

`.env` is listed in `.gitignore`, so the password won't be pushed to Git.

## 2. Start the backend

```bash
cd backend
npm install
npm start
```

You should see:

```
Connected to Redis successfully (PONG)
Redis key "todos" initialised to []
TODO backend listening on http://localhost:3001
```

If you see `Error starting server: Could not connect to Redis. Check your .env file.`, then the host, port or password in `.env` is wrong, or `.env` isn't in the `backend` folder.

Each time the backend starts, it resets the Redis key `todos` to `[]`, as the assignment requires.

## 3. Start the React Native app

```bash
cd mobile
npm install
npx expo start
```

Then press:

- **`w`** to open it in the web browser. **Use this one for the Chrome DevTools part of the video.**
- **`i`** for the iOS simulator, or **`a`** for the Android emulator. The app uses `10.0.2.2` automatically on Android.
- On a **physical phone with Expo Go**, `localhost` means the phone itself. Change `API_URL` at the top of `App.js` to your computer's LAN IP, e.g. `http://192.168.1.20:3001`.

## API

| Route | Method | Request body | Response body |
|-------|--------|--------------|---------------|
| `/load`  | GET  | none | JSON array, e.g. `["brush teeth","study for test"]` or `[]` |
| `/save`  | POST | JSON array of strings | `{"status":"save successful"}` |
| `/clear` | GET  | none | `{"status":"clear successful"}` |

`/save` returns `400` if the body isn't an array of strings.

### Storage format
The whole list is stored under one Redis key, `todos`, as a **string**: a JSON array turned into text.

- `/save` runs `JSON.stringify(array)` and then `SET todos <string>`.
- `/load` runs `GET todos` and then `JSON.parse(string)`, and sends back the array.
- `/clear` and server startup run `SET todos "[]"`.

## How the app behaves

- **On launch:** `useEffect` sends `GET /load` and puts the result in state.
- **Add / Edit / Delete:** these only call `setTodos(...)` and send **no network requests**.
- **Edit:** tapping the pencil fills the textbox and changes **Add** to **Edit**. Tapping **Edit** updates the item, empties the textbox and changes the button back to **Add**.
- **Save:** sends `POST /save` with the current list as the body.
- **Restore:** sends `GET /load` and replaces the displayed list with what's stored in Redis.
- **Clear:** sends `GET /clear`, then empties the displayed list.
