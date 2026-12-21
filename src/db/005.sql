-- One counter per campus and category. No individual submissions.
CREATE TABLE feedback (
  campus TEXT NOT NULL CHECK(campus IN ('upb','simulation')),
  category TEXT NOT NULL CHECK(category IN ('helpful','map','search','routing','access','panorama')),
  count INTEGER NOT NULL CHECK(count > 0),
  PRIMARY KEY(campus,category)
);
PRAGMA user_version=5;
