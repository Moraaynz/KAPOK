CREATE TABLE milestones (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id INTEGER NOT NULL
    REFERENCES workspaces(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  target_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'Planned'
    CHECK (status IN ('Planned', 'Achieved')),
  created_by INTEGER NOT NULL
    REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX milestones_workspace_id_idx ON milestones(workspace_id);
CREATE INDEX milestones_status_idx ON milestones(status);
