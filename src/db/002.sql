CREATE TABLE search_index(revision INTEGER PRIMARY KEY REFERENCES revisions(id), terms TEXT NOT NULL);
PRAGMA user_version=2;
