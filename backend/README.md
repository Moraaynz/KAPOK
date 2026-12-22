# Backend KAPOK

## Menjalankan server pengembangan

Jalankan perintah berikut dari folder `backend`:

```cmd
npm run dev
```

Data disimpan secara lokal pada `backend/data/store.json`. PostgreSQL tidak diperlukan.
Halaman frontend dapat dibuka di `http://localhost:3000/app`.

## Membuat akun pengguna

`POST /api/users` menerima JSON berikut:

```json
{
  "name": "Nama Pengguna",
  "email": "pengguna@example.com",
  "password": "password-uji"
}
```

Password disimpan dalam bentuk hash. Respons berhasil tidak mengembalikan hash password.

## Login pengguna

`POST /api/users/login` menerima email dan password:

```json
{
  "email": "pengguna@example.com",
  "password": "password-uji"
}
```

Jika cocok, backend mengembalikan token JWT yang berlaku selama satu jam. Jangan membagikan token tersebut.

## Melihat profil sendiri

`GET /api/users/me` memerlukan header autentikasi:

```text
Authorization: Bearer <token>
```

Token diperoleh dari endpoint login. Rute ini hanya mengembalikan data profil, bukan hash password.

## Skema workspace

`database/workspace_schema.sql` membuat tabel workspace dan relasi anggota. Pemilik disimpan pada `workspaces.owner_id`, sedangkan anggota tambahan disimpan pada `workspace_members`.

## API workspace

Semua rute workspace memerlukan header `Authorization: Bearer <token>`:

- `GET /api/workspaces` menampilkan workspace milik pengguna atau yang diikuti sebagai anggota.
- `POST /api/workspaces` membuat workspace dengan JSON berisi `name` dan `description` opsional.
- `GET /api/workspaces/:workspaceId/members` menampilkan anggota workspace.
- `POST /api/workspaces/:workspaceId/members` menambah anggota berdasarkan email. Hanya pemilik workspace yang dapat menjalankannya.

## Skema tugas

`database/task_schema.sql` membuat tabel tugas dengan status `To Do`, `In Progress`, atau `Done`. Tugas terhubung ke workspace dan dapat memiliki deskripsi, deadline, pembuat, serta penanggung jawab.

## API tugas

Semua rute tugas memerlukan header `Authorization: Bearer <token>` dan akses ke workspace:

- `GET /api/workspaces/:workspaceId/tasks` menampilkan daftar tugas.
- `POST /api/workspaces/:workspaceId/tasks` membuat tugas.
- `PATCH /api/workspaces/:workspaceId/tasks/:taskId` memperbarui tugas.
- `DELETE /api/workspaces/:workspaceId/tasks/:taskId` menghapus tugas.

## Skema milestone

`database/milestone_schema.sql` membuat tabel milestone dengan status `Planned` atau `Achieved`. Setiap milestone terhubung ke workspace dan memiliki nama, deskripsi, tanggal target, serta pembuat.

## API milestone

Semua rute milestone memerlukan header `Authorization: Bearer <token>` dan akses ke workspace:

- `GET /api/workspaces/:workspaceId/milestones` menampilkan daftar milestone.
- `POST /api/workspaces/:workspaceId/milestones` membuat milestone.
- `PATCH /api/workspaces/:workspaceId/milestones/:milestoneId` memperbarui milestone.
- `DELETE /api/workspaces/:workspaceId/milestones/:milestoneId` menghapus milestone.