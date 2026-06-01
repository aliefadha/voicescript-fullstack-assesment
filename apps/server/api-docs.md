# VoiceScript REST API Documentation


This guide details all available endpoints, request/response formats, security requirements, and validation schemas.

---

## 🔑 Global API Features

### Base Configuration
- **Base URL**: `http://localhost:3000` (Local Development)
- **Content-Type**: `application/json` (unless specified otherwise for uploads)
- **API Prefix**: `/api`

### 🔒 Authentication System
The API uses JSON Web Tokens (JWT) for authentication. There are two tiers of tokens:
1. **Access Token**: Short-lived (15 minutes). Sent in the `Authorization` header as a Bearer token:
   ```http
   Authorization: Bearer <access_token>
   ```
2. **Refresh Token**: Long-lived (7 days). Saved in the database and used to acquire new access tokens when they expire, reducing the frequency of password prompts.

### 🛡️ Idempotent Operations
To prevent duplication or race conditions on state-modifying requests, the `PATCH` endpoints for both **Jobs** and **Submissions** support Idempotency Keys. 
- You can pass the key in the JSON body (`idempotencyKey`) or in the headers:
  - `Idempotency-Key`
  - `X-Idempotency-Key`
- Requests containing an identical key within a short time window will return cached/safe results rather than executing the backend logic twice.

---

## 🗺️ Route Summary Matrix

| Method | Endpoint | Auth | Description |
|:---|:---|:---:|:---|
| **GET** | `/api/health` | 🔓 | Server status / Health Check |
| **POST** | `/api/auth/login` | 🔓 | Log in & obtain tokens |
| **POST** | `/api/auth/refresh` | 🔓 | Refresh an expired Access Token |
| **POST** | `/api/auth/logout` | 🔓 | Invalidate Refresh Token |
| **GET** | `/api/users` | 🔓 | Query/list registered users |
| **POST** | `/api/users` | 🔓 | Create a new user account |
| **GET** | `/api/users/:id` | 🔓 | Retrieve a single user by UUID |
| **PATCH** | `/api/users/:id` | 🔓 | Update user attributes |
| **DELETE** | `/api/users/:id` | 🔓 | Remove a user account |
| **GET** | `/api/jobs` | 🔒 | List scoped transcription jobs |
| **POST** | `/api/jobs` | 🔓 | Create a transcription job |
| **GET** | `/api/jobs/:id` | 🔓 | Get transcription job details |
| **PATCH** | `/api/jobs/:id` | 🔒 | Update job details (supports Idempotency) |
| **POST** | `/api/jobs/:id/audio` | 🔓 | Upload job audio (multipart) |
| **DELETE** | `/api/jobs/:id` | 🔓 | Delete a transcription job |
| **GET** | `/api/submissions` | 🔒 | List scoped submissions |
| **GET** | `/api/submissions/job/:jobId` | 🔓 | List submissions under a specific Job |
| **POST** | `/api/submissions` | 🔓 | Submit a transcript draft |
| **POST** | `/api/submissions/:id/document` | 🔒 | Upload transcript document (multipart) |
| **PATCH** | `/api/submissions/:id` | 🔒 | Update submission details/reviews |
| **DELETE** | `/api/submissions/:id` | 🔒 | Remove a submission draft |
| **GET** | `/api/payments` | 🔒 | Get user payouts history |

---

## 1. 🏥 Health & System API

### GET `/api/health`
Check if the API server is up and responsive.

- **Authentication**: None
- **Response**: `200 OK`
- **Body Format**: `text/plain`
- **Example Response**:
  ```text
  OK
  ```

---

## 2. 🔐 Authentication API

### POST `/api/auth/login`
Authenticate email and password credentials to receive JWT tokens.

- **Authentication**: None
- **Request Body**:
  ```json
  {
    "email": "superadmin@gmail.com",
    "password": "12345678"
  }
  ```
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "message": "Login successful",
    "data": {
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "eyJhbGciOi..."
    }
  }
  ```

---

### POST `/api/auth/refresh`
Exchange a valid long-lived Refresh Token for a fresh short-lived Access Token.

- **Authentication**: None
- **Request Body**:
  ```json
  {
    "refreshToken": "eyJhbGciOi..."
  }
  ```
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "accessToken": "eyJhbGciOi..."
  }
  ```

---

### POST `/api/auth/logout`
Invalidates the supplied Refresh Token, ensuring it can never be used again.

- **Authentication**: None
- **Request Body**:
  ```json
  {
    "refreshToken": "eyJhbGciOi..."
  }
  ```
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "message": "Logout successful"
  }
  ```

---

## 3. 👥 Users API

### GET `/api/users`
List all users with optional filtering.

- **Authentication**: None
- **Query Parameters**:
  - `role` (string, optional) - Match strictly `ADMIN` | `EDITOR` | `REPORTER`
  - `location` (string, optional) - Match a user location substring
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
        "name": "Jane Doe",
        "email": "janedoe@example.com",
        "role": "REPORTER",
        "location": "Jakarta, Indonesia",
        "createdAt": "2026-06-01T12:00:00.000Z"
      }
    ],
    "message": "retrieved successfully"
  }
  ```

---

### POST `/api/users`
Create a new user. 

- **Authentication**: None
- **Zod Validation Rules**:
  - `name`: string, min length 1
  - `email`: string, must be valid email format
  - `password`: string, min length 8
  - `location`: string, min length 1
  - `role`: enum of `ADMIN` | `EDITOR` | `REPORTER`
- **Request Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "janedoe@example.com",
    "password": "supersecurepassword123",
    "location": "Jakarta, Indonesia",
    "role": "REPORTER"
  }
  ```
- **Response**: `201 Created`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
      "name": "Jane Doe",
      "email": "janedoe@example.com",
      "role": "REPORTER",
      "location": "Jakarta, Indonesia"
    },
    "message": "created successfully"
  }
  ```

---

### GET `/api/users/:id`
Fetch a specific user's public info by UUID.

- **Authentication**: None
- **Response**: `200 OK` (or `404 Not Found` if user doesn't exist)
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
      "name": "Jane Doe",
      "email": "janedoe@example.com",
      "role": "REPORTER",
      "location": "Jakarta, Indonesia"
    },
    "message": "retrieved successfully"
  }
  ```

---

### PATCH `/api/users/:id`
Updates details on an existing user account. All fields inside the body are optional.

- **Authentication**: None
- **Request Body**:
  ```json
  {
    "name": "Jane Doe Updated",
    "location": "Surabaya, Indonesia"
  }
  ```
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
      "name": "Jane Doe Updated",
      "email": "janedoe@example.com",
      "role": "REPORTER",
      "location": "Surabaya, Indonesia"
    },
    "message": "update successfully"
  }
  ```

---

### DELETE `/api/users/:id`
Deletes a user account.

- **Authentication**: None
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": null,
    "message": "delete successfully"
  }
  ```

---

## 4. 💼 Jobs API

### GET `/api/jobs`
List transcription jobs.

- **Authentication**: 🔒 **Required**
- **Access Scope**: 
  - `ADMIN`: View all jobs across the system.
  - `REPORTER` & `EDITOR`: View jobs assigned to them, or open jobs in their location city depending on security constraints.
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "c138fd90-e17f-474c-8822-6b946890ae12",
        "caseName": "Case Beta - Transcription Request",
        "duration": 1800,
        "location": "Jakarta Court Room 4",
        "reporterPayment": 15000,
        "editorPayment": 10000,
        "status": "NEW",
        "isRemote": false,
        "audioUrl": null,
        "reporterId": null,
        "editorId": null
      }
    ],
    "message": "retrieved successfully"
  }
  ```

---

### POST `/api/jobs`
Create a transcription job.

- **Authentication**: None
- **Zod Validation Rules**:
  - `caseName`: string, min length 1
  - `duration`: number, must be `>= 0`
  - `location`: string, min length 1
  - `reporterPayment`: number, must be `>= 0` (value in cents or primary currency)
  - `editorPayment`: number, must be `>= 0` (value in cents or primary currency)
  - `status`: enum of `NEW` | `ASSIGNED` | `TRANSCRIBED` | `REVIEWED` | `COMPLETED` (optional, defaults to `NEW`)
  - `reporterId`: optional string (UUID)
  - `editorId`: optional string (UUID)
  - `isRemote`: optional boolean (defaults to `false`)
- **Request Body**:
  ```json
  {
    "caseName": "Case Beta - Transcription Request",
    "duration": 1800,
    "location": "Jakarta District Court Room 4",
    "reporterPayment": 15000,
    "editorPayment": 10000,
    "status": "NEW",
    "isRemote": false
  }
  ```
- **Response**: `201 Created`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "c138fd90-e17f-474c-8822-6b946890ae12",
      "caseName": "Case Beta - Transcription Request",
      "duration": 1800,
      "location": "Jakarta District Court Room 4",
      "reporterPayment": 15000,
      "editorPayment": 10000,
      "status": "NEW",
      "isRemote": false
    },
    "message": "created successfully"
  }
  ```

---

### GET `/api/jobs/:id`
Retrieves full details for a single job UUID.

- **Authentication**: None
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "c138fd90-e17f-474c-8822-6b946890ae12",
      "caseName": "Case Beta - Transcription Request",
      "duration": 1800,
      "location": "Jakarta Court Room 4",
      "status": "NEW",
      "reporterPayment": 15000,
      "editorPayment": 10000,
      "isRemote": false,
      "audioUrl": null
    },
    "message": "retrieved successfully"
  }
  ```

---

### PATCH `/api/jobs/:id`
Partially update an existing job posting. Supports optional Idempotency.

- **Authentication**: 🔒 **Required**
- **Headers**:
  - `Idempotency-Key`: optional unique string to prevent duplicate processing
- **Request Body**:
  ```json
  {
    "status": "ASSIGNED",
    "reporterId": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1"
  }
  ```
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "c138fd90-e17f-474c-8822-6b946890ae12",
      "caseName": "Case Beta - Transcription Request",
      "status": "ASSIGNED",
      "reporterId": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1"
    },
    "message": "update successfully"
  }
  ```

---

### POST `/api/jobs/:id/audio`
Upload a media file (.mp3, .wav, etc.) for the job.

- **Authentication**: None
- **Content-Type**: `multipart/form-data`
- **Form Fields**:
  - `audio`: File (binary)
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "c138fd90-e17f-474c-8822-6b946890ae12",
      "audioUrl": "/uploads/1780112345678-sample_audio.mp3"
    },
    "message": "Audio uploaded successfully"
  }
  ```

---

### DELETE `/api/jobs/:id`
Permanently remove a job.

- **Authentication**: None
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": null,
    "message": "delete successfully"
  }
  ```

---

## 5. 📝 Submissions API

### GET `/api/submissions`
List all submission records.

- **Authentication**: 🔒 **Required**
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "90afbd89-89a7-47ab-18df-d5e0fc21b100",
        "jobId": "c138fd90-e17f-474c-8822-6b946890ae12",
        "submittedById": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
        "reviewedById": null,
        "notes": "Draft transcript submission.",
        "status": "PENDING",
        "documentUrl": null
      }
    ],
    "message": "retrieved successfully"
  }
  ```

---

### GET `/api/submissions/job/:jobId`
List all submissions related to a specific Job ID.

- **Authentication**: None
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "90afbd89-89a7-47ab-18df-d5e0fc21b100",
        "jobId": "c138fd90-e17f-474c-8822-6b946890ae12",
        "status": "PENDING",
        "notes": "Draft transcript submission."
      }
    ],
    "message": "retrieved successfully"
  }
  ```

---

### POST `/api/submissions`
Create a draft/initial submission entry.

- **Authentication**: None
- **Zod Validation Rules**:
  - `jobId`: string, must be valid UUID
  - `submittedById`: string, must be valid UUID
  - `reviewedById`: optional string, must be valid UUID
  - `notes`: optional string
  - `status`: optional enum of `PENDING` | `APPROVED` | `REJECTED` (defaults to `PENDING`)
- **Request Body**:
  ```json
  {
    "jobId": "c138fd90-e17f-474c-8822-6b946890ae12",
    "submittedById": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
    "notes": "Draft transcript submission.",
    "status": "PENDING"
  }
  ```
- **Response**: `201 Created`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "90afbd89-89a7-47ab-18df-d5e0fc21b100",
      "jobId": "c138fd90-e17f-474c-8822-6b946890ae12",
      "submittedById": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
      "notes": "Draft transcript submission.",
      "status": "PENDING"
    },
    "message": "created successfully"
  }
  ```

---

### POST `/api/submissions/:id/document`
Upload a document/transcript file (.pdf, .docx, .txt) associated with the submission.

- **Authentication**: 🔒 **Required**
- **Content-Type**: `multipart/form-data`
- **Form Fields**:
  - `document`: File (binary)
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "90afbd89-89a7-47ab-18df-d5e0fc21b100",
      "documentUrl": "/uploads/documents/1780112345999-transcript.txt"
    },
    "message": "Document uploaded successfully"
  }
  ```

---

### PATCH `/api/submissions/:id`
Updates submission attributes, including review assignment, status (approved/rejected), or commentary. Supports Idempotency.

- **Authentication**: 🔒 **Required**
- **Request Body**:
  ```json
  {
    "status": "APPROVED",
    "notes": "Reviewed and approved transcript document."
  }
  ```
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "id": "90afbd89-89a7-47ab-18df-d5e0fc21b100",
      "status": "APPROVED",
      "notes": "Reviewed and approved transcript document."
    },
    "message": "updated successfully"
  }
  ```

---

### DELETE `/api/submissions/:id`
Removes a submission record.

- **Authentication**: 🔒 **Required**
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": null,
    "message": "deleted successfully"
  }
  ```

---

## 6. 💳 Payments API

### GET `/api/payments`
Retrieve all payout history scoped strictly to the authenticated user.

- **Authentication**: 🔒 **Required**
- **Response**: `200 OK`
- **Response Body**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "b0af89cd-7d9a-41ab-bcde-fa50fbc12e12",
        "jobId": "c138fd90-e17f-474c-8822-6b946890ae12",
        "userId": "e3b62489-08a9-467b-891d-ea5e6cf1e4a1",
        "amount": 15000,
        "status": "PENDING",
        "createdAt": "2026-06-01T12:05:00.000Z"
      }
    ],
    "message": "retrieved successfully"
  }
  ```
