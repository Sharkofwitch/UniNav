-- Old counters expire within one minute and cannot be attributed to accounts.
DROP TABLE attempts;
CREATE TABLE attempts(
  bucket INTEGER NOT NULL,
  account TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY(bucket, account)
);
PRAGMA user_version=4;
