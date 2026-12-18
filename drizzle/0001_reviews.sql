CREATE TABLE reviews (id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, revision INTEGER NOT NULL, doc TEXT NOT NULL, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE viewers (project TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE, handle TEXT NOT NULL, PRIMARY KEY(project,handle));
--> statement-breakpoint
CREATE INDEX viewers_by_handle ON viewers(handle);
