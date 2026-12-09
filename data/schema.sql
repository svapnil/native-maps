-- One row per label. Bounding boxes / polygons come later.
CREATE TABLE IF NOT EXISTS places (
  id        INTEGER PRIMARY KEY,
  name      TEXT    NOT NULL,
  kind      TEXT    NOT NULL CHECK (kind IN ('city','town','neighborhood','region','water','park')),
  lat       REAL    NOT NULL,
  lon       REAL    NOT NULL,
  angle     REAL,                       -- text rotation, clockwise degrees (river labels)
  source    TEXT    NOT NULL,           -- which labels/*.json file it came from
  src_x     REAL,                       -- pixel position in the source PNG,
  src_y     REAL,                       --   kept so we can re-georeference later
  style     TEXT,                       -- JSON {font,size,color} from the PSD text layer
  notes     TEXT
);
CREATE INDEX IF NOT EXISTS places_kind ON places(kind);
CREATE INDEX IF NOT EXISTS places_name ON places(name);
